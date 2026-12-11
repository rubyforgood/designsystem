import { html } from "lit";
import "./table.js";

export default {
  title: "Components/Table",
  component: "rfg-table",
  tags: ["autodocs"],
  parameters: {
    docs: {
      description: {
        component: [
          "A table lays out records in rows and columns so people can scan and compare them. Wrap your own `<table>` in `<rfg-table>`. It scrolls sideways on narrow screens instead of squeezing columns, and top-aligns every cell.",
          "",
          "**When to use**",
          "- To list records that share the same fields, such as projects, tasks or invoices.",
          "- Add a class to cells to format a column the same way every time. `numeric`, `quantity` and `percent` right-align with even-width digits. `date` never wraps. `notes` caps a text column's width so long text wraps inside it.",
          "- Limit very long text to three lines by putting it in an element with the class `clamp`. When it is longer, a \"Full text\" button appears after it and shows the rest. `clip` cuts text to one line with an ellipsis; use it only where the full text is on the record's own page.",
          "",
          "**When not to use**",
          "- For a few headline numbers, use Stats.",
          "- For a single record's details, use a Card.",
          "- It doesn't freeze columns, select rows or add batch actions. Build those in your app if you need them.",
          "",
          "**Accessibility**",
          "- Give every table a `<caption>` that names what it lists. It can be visually hidden. The component warns in the console if it is missing.",
          "- Use real `<th>` header cells.",
          "- Wide tables scroll horizontally instead of reflowing, which WCAG allows for data tables.",
          "",
          "[Full guidelines in the spec](https://github.com/rubyforgood/designsystem/blob/main/spec/components.md#table)",
        ].join("\n"),
      },
    },
  },
  render: () => html`
    <rfg-table>
      <table>
        <caption>Projects updated this week</caption>
        <thead>
          <tr>
            <th class="date">Date</th>
            <th>Project</th>
            <th class="numeric">Tasks completed</th>
            <th class="notes">Notes</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td class="date">Jun 19, 2026</td>
            <td>Website redesign</td>
            <td class="numeric">1,284</td>
            <td class="notes"><div class="clamp">Kickoff notes from the design workshop: the team agreed on three homepage directions, asked for a plainer navigation, and flagged the donation form as the first thing to rework. Content for the About page is still waiting on legal review, and the photography brief goes out next week.</div></td>
          </tr>
          <tr>
            <td class="date">Jun 18, 2026</td>
            <td>Annual report</td>
            <td class="numeric">88</td>
            <td class="notes"><div class="clamp">Final edits.</div></td>
          </tr>
        </tbody>
      </table>
    </rfg-table>
  `,
};

export const Default = {};

export const WrappingCellStillTopAligns = {
  name: "Wrapping cell",
  parameters: {
    docs: {
      description: {
        story: "When one cell wraps onto a second line, the other cells in the row stay at the top.",
      },
    },
  },
  render: () => html`
    <rfg-table>
      <table>
        <caption>Tasks for Website redesign</caption>
        <thead>
          <tr>
            <th>Task</th>
            <th class="notes">Description</th>
            <th class="numeric">Hours</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>Draft homepage copy</td>
            <td style="white-space: normal; max-width: 12rem;">
              A long description that genuinely wraps onto a second line, to check the row's other cells stay at the top instead of centering.
            </td>
            <td class="numeric">12</td>
          </tr>
        </tbody>
      </table>
    </rfg-table>
  `,
};

export const MissingCaptionWarns = {
  name: "Missing caption",
  parameters: {
    docs: {
      description: {
        story: "A table with no `<caption>`. The component logs a console warning so you can fix it.",
      },
    },
  },
  render: () => html`
    <rfg-table>
      <table>
        <thead>
          <tr><th>Task</th></tr>
        </thead>
        <tbody>
          <tr><td>No caption on this table</td></tr>
        </tbody>
      </table>
    </rfg-table>
  `,
};

export const LongText = {
  name: "Long text",
  parameters: {
    docs: {
      description: {
        story: "Text in a `clamp` element is limited to three lines. When it is longer, a button after it shows the rest. A note that fits has no button.",
      },
    },
  },
  render: () => html`
    <rfg-table>
      <table>
        <caption>Case notes</caption>
        <thead>
          <tr>
            <th>Case</th>
            <th class="notes">Note</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>Case 4312</td>
            <td class="notes"><div class="clamp">The family was referred by the school counselor in September. Since then two home visits have taken place, the housing application has been resubmitted with the missing proof of income, and a follow-up call with the landlord is scheduled for the first week of next month.</div></td>
          </tr>
          <tr>
            <td>Case 4313</td>
            <td class="notes"><div class="clamp">Closed after one visit.</div></td>
          </tr>
        </tbody>
      </table>
    </rfg-table>
  `,
};

export const SingleLineClip = {
  name: "Single-line clip",
  parameters: {
    docs: {
      description: {
        story: "`clip` cuts text to one line with an ellipsis. The rest of the text is not available on the page, so use it only where the record's own page shows it in full.",
      },
    },
  },
  render: () => html`
    <rfg-table>
      <table>
        <caption>Linked pages</caption>
        <thead>
          <tr>
            <th>Page</th>
            <th class="clip">Address</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>Annual report</td>
            <td class="clip">https://example.org/about/reports/annual/2026/full-report-with-appendices</td>
          </tr>
        </tbody>
      </table>
    </rfg-table>
  `,
};
