#!/usr/bin/env ruby
# AUDIT-READS: DOCS, spec/, components/, tokens/, plugin/, examples/, bin/
# Links inside the documentation that point at a heading nobody wrote, or wrote and then renamed.
#
#     ruby bin/design/doc-link-audit.rb
#
# **Extracted from page-audit.rb on 2026-09-23**, where this lived as a few dozen lines bolted
# onto an otherwise Rails/ERB-specific script. It's the one piece of that file with zero Rails
# coupling -- no `Rails.`, no ERB, just `File.read` and regex over `.md` files -- so it's also the
# one piece of Phase 3's genericization that didn't need reimplementing, only extracting. See
# docs/portability/phase-3-source-audits.md for the fuller reasoning.
#
# Seven of these accumulated during the Human Essentials migration this was extracted from, and
# every one turned out to be a section that had been renamed rather than one that never existed --
# `#target-size` had become "Tap targets", `#pills` "Status pills" -- plus two written as bare
# fragments while pointing at a heading in a different file. A cross-reference that silently goes
# nowhere is worse than no cross-reference, because the reader assumes the explanation exists and
# cannot find it.
#
# It also reads the places a link to the spec hides outside a document: the comments, strings and Storybook
# descriptions in code (2026-12-12). When the spec moved into chapters, about 120 of those pointed at sections of
# the old `design.md` that no longer existed, and nothing noticed, because this script read only `.md` files.
# A link there is either a GitHub URL into this repository (`.../blob/main/spec/components.md#table`) or a path
# from the repository root (`spec/components.md#table`, `design.md#colors`); both are checked against the
# headings of the file they name, and so is a path with no fragment against the file existing. A bare `README.md`
# or a path under another repository is not a link into this one and is left alone.
#
#     ruby bin/design/doc-link-audit.rb --selftest    # the matcher against planted links, with no files read
#
# Exit codes: 0 nothing dead, 1 at least one dead link.

ROOT = File.expand_path("../..", __dir__)
Dir.chdir(ROOT)

# Recurses into subdirectories -- docs/portability/*.md would be invisible to a bare `docs/*.md`
# glob, and a doc-link checker that cannot see its own working notes is a strange thing to ship.
DOCS = ["design.md", *Dir["docs/**/*.md"], *Dir["archive/**/*.md"], *Dir["spec/**/*.md"]].select { |f| File.exist?(f) }

def slugs_in(path)
  text = File.read(path)
  ids = text.scan(/<a id="([^"]+)"/).flatten
  # `1,6` and not `2,6`: a document with h1 part-dividers needs those counted too, or its own
  # table of contents reports as broken. A false positive in the checker, caught by reading what
  # it accused rather than trusting the count.
  headings = text.scan(/^\#{1,6}\s+(.+)$/).flatten
    .map { |h| h.downcase.gsub(/[^a-z0-9 -]/, "").tr(" ", "-") }
  (ids + headings).to_set
end

SLUGS = DOCS.to_h { |f| [f, slugs_in(f)] }

# Links into this repository as they appear in code. The first group is the path, the second the fragment.
REPO_URL = %r{https://github\.com/rubyforgood/designsystem/(?:blob|tree)/main/([\w./-]+?\.md|[\w./-]+?)(?:#([\w-]+))?(?=[\s)"'`>\]]|$)}
ROOT_PATH = %r{(?<![\w./-])((?:design\.md|(?:spec|docs|tokens|components|plugin|examples|bin|archive)/[\w./-]+?\.md))(?:#([\w-]+))?(?![\w-])}

# Dead links in one file's text. `slugs` answers "which headings does this path have", nil when the path is no file.
def dead_in_source(text, slugs)
  found = []
  # CHECK source-links
  text.scan(REPO_URL) { |path, frag| found << [path, frag] if path.end_with?(".md") }
  without_urls = text.gsub(REPO_URL, " ")
  without_urls.scan(ROOT_PATH) { |path, frag| found << [path, frag] }
  found.uniq.reject { |path, frag|
    known = slugs.call(path)
    known && (frag.nil? || known.include?(frag))
  }.map { |path, frag| frag ? "#{path}##{frag}" : path }
end

if ARGV.include?("--selftest")
  table = { "spec/components.md" => Set["table", "icon-tile-and-avatar"], "design.md" => Set["colors"] }
  lookup = ->(path) { table[path] }
  controls = [
    ["positive", "a URL into a heading that is gone", "[x](https://github.com/rubyforgood/designsystem/blob/main/spec/components.md#no-such-heading)", ["spec/components.md#no-such-heading"]],
    ["positive", "a root path into a heading that is gone", "// see spec/components.md#removed-section for the rule", ["spec/components.md#removed-section"]],
    ["positive", "the old design.md heading", "Full guidelines: design.md#status-pills", ["design.md#status-pills"]],
    ["positive", "a path to a file that does not exist", "see docs/portability/gone.md", ["docs/portability/gone.md"]],
    ["negative", "a heading that exists, as a URL", "(https://github.com/rubyforgood/designsystem/blob/main/spec/components.md#table)", []],
    ["negative", "a heading that exists, as a path", "see spec/components.md#icon-tile-and-avatar.", []],
    ["negative", "a path to a file that exists, with no fragment", "see design.md for the index", []],
    ["negative", "another repository's file with a heading that does not exist here", "https://github.com/other/repo/blob/main/spec/components.md#nope", []],
    ["negative", "a bare README.md, which is not a root path", "see README.md#install", []],
    ["negative", "a file path that merely ends the same way", "my-docs/portability/x.md#y", []],
  ]
  wrong = controls.reject { |_, _, text, expect| dead_in_source(text, lookup).sort == expect.sort }
  controls.each { |kind, what, text, expect| puts format("  %-3s %-8s %s", (wrong.map(&:last).include?(expect) && wrong.any? { |w| w[2] == text }) ? "BAD" : "ok", kind, what) }
  if wrong.empty?
    puts "selftest ok: #{controls.count { |c| c[0] == 'positive' }} positive and #{controls.count { |c| c[0] == 'negative' }} negative controls behaved as intended"
    exit 0
  end
  puts "selftest FAILED: #{wrong.size} control(s) behaved wrongly"
  exit 1
end

# Every tracked file that is not a document, not generated and not the archive's own record. The archive is skipped as a source
# of links because its files are a frozen record that points at the paths of the time; it is still a valid target.
# Files whose own self-tests plant dead links on purpose; reading them would report the controls as defects.
PLANTED = %w[bin/design/doc-link-audit.rb bin/design/spec-lint.py].freeze
SOURCES = Dir["{components,tokens,plugin,examples,bin,.github}/**/*", "*.js", "*.json", "*.yml", "*.cjs", "*.mjs"]
  .reject { |f| PLANTED.include?(f) || !File.file?(f) || f.end_with?(".md") || f =~ %r{(^|/)(node_modules|dist|storybook-static)/} || f.end_with?(".json") && File.size(f) > 500_000 }
  .select { |f| f =~ /\.(js|mjs|cjs|rb|py|yml|yaml|html|json|css|sh)\z/ }

# CHECK doc-links
dead_links = DOCS.flat_map { |f|
  text = File.read(f)
  same = text.scan(/\]\(#([a-z0-9-]+)\)/).flatten.reject { |a| SLUGS[f].include?(a) }
    .map { |a| "#{f}: ##{a}" }
  # **Resolved against the file holding the link, not the working directory.** A version that
  # looked up a relative path as written, found no entry, and fell through to `!File.exist?` would
  # read "cannot find the file" as "fine" -- which passes a link whose target is being renamed out
  # from under it in the same commit. A link the checker cannot resolve is a defect, not a skip.
  cross = text.scan(%r{\]\(([\w./-]+\.md)#([a-z0-9-]+)\)}).reject { |target, frag|
    resolved = File.expand_path(target, File.dirname(f)).delete_prefix("#{Dir.pwd}/")
    SLUGS[resolved]&.include?(frag)
  }.map { |target, frag| "#{f}: #{target}##{frag}" }
  same + cross
}.uniq

LOOKUP = lambda { |path|
  return SLUGS[path] if SLUGS.key?(path)
  File.file?(path) ? Set.new : nil   # a file that is not a document: no headings, but it exists
}
source_dead = SOURCES.flat_map { |f|
  text = begin File.read(f) rescue next [] end
  dead_in_source(text.scrub, LOOKUP).map { |l| "#{f}: #{l}" }
}
dead_links = (dead_links + source_dead).uniq

if dead_links.empty?
  puts "#{DOCS.size} document(s) and #{SOURCES.size} source file(s) checked, no dead links."
  exit 0
end

puts "== documentation links pointing at a heading that does not exist (#{dead_links.size})"
dead_links.sort.each { |l| puts format("    DEFECT  %s", l) }
puts
puts "#{DOCS.size} document(s) and #{SOURCES.size} source file(s) checked, #{dead_links.size} dead link(s)."
exit 1
