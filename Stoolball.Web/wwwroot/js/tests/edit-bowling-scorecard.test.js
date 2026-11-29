const objectUnderTestFactory = require("../edit-bowling-scorecard");

function overRow(index, bowler) {
  return `
    <tr class="bowling-scorecard-editor__over">
      <th scope="row" id="over-header--${index}--">
        <label class="bowling-scorecard-editor__bowler-label" for="CurrentInnings_OversBowledSearch_[${index}]__BowledBy">bowler</label>
        <input class="scorecard__player-name" name="CurrentInnings.OversBowledSearch[${index}].BowledBy" id="CurrentInnings_OversBowledSearch_[${index}]__Bowler" aria-labelledby="over-bowler-header" type="text" value="${bowler}" />
      </th>
      <td>
        <label for="CurrentInnings_OversBowledSearch_[${index}]__BallsBowled">Balls bowled <small>(excluding extras)</small></label>
        <input class="scorecard__balls" name="CurrentInnings.OversBowledSearch[${index}].BallsBowled" id="CurrentInnings_OversBowledSearch_[${index}]__BallsBowled" aria-labelledby="over-balls-header over-header--${index}--" type="number" value="" />
      </td>
    </tr>`;
}

function setUpPage(existingBowlers) {
  document.body.innerHTML = `
    <div>
      <table class="bowling-scorecard-editor" data-autofocus="false">
        <tbody>${existingBowlers.map((b, i) => overRow(i, b)).join("")}</tbody>
      </table>
    </div>
    <p class="bowling-scorecard__full-name-tip d-none"></p>
    <script type="text/x-template" id="over-template"><table>${overRow(0, "")}</table></script>`;
}

// Run only the DOMContentLoaded handler of this copy of the script. Dispatching the event would also run the handlers
// of copies loaded earlier, attaching several editors to the same page.
function loadScript() {
  const addEventListener = jest
    .spyOn(window, "addEventListener")
    .mockImplementation(() => {});
  jest.isolateModules(() => {
    require("../edit-bowling-scorecard");
  });
  const [, onDOMContentLoaded] = addEventListener.mock.calls.find(
    ([type]) => type === "DOMContentLoaded"
  );
  addEventListener.mockRestore();
  onDOMContentLoaded();
}

describe("edit-bowling-scorecard.js", () => {
  describe("ordinalSuffixOf", () => {
    it("should format ordinals correctly", () => {
      const objectUnderTest = objectUnderTestFactory();

      expect(objectUnderTest.ordinalSuffixOf(1)).toBe("1st");
      expect(objectUnderTest.ordinalSuffixOf(2)).toBe("2nd");
      expect(objectUnderTest.ordinalSuffixOf(3)).toBe("3rd");
      expect(objectUnderTest.ordinalSuffixOf(4)).toBe("4th");
      expect(objectUnderTest.ordinalSuffixOf(11)).toBe("11th");
      expect(objectUnderTest.ordinalSuffixOf(12)).toBe("12th");
      expect(objectUnderTest.ordinalSuffixOf(13)).toBe("13th");
      expect(objectUnderTest.ordinalSuffixOf(21)).toBe("21st");
      expect(objectUnderTest.ordinalSuffixOf(22)).toBe("22nd");
      expect(objectUnderTest.ordinalSuffixOf(23)).toBe("23rd");
    });
  });

  describe("Add an over", () => {
    function clickAddOver() {
      const button = document.querySelector(
        ".bowling-scorecard-editor__add-over"
      );
      button.removeAttribute("disabled");
      button.click();
    }

    it("adds a row", () => {
      setUpPage(["Jane", "Sam"]);
      loadScript();

      clickAddOver();

      expect(document.querySelectorAll("tbody > tr").length).toBe(3);
    });

    it("updates the index in the names, ids and labels of the new row", () => {
      setUpPage(["Jane", "Sam"]);
      loadScript();

      clickAddOver();

      const newRow = document.querySelectorAll("tbody > tr")[2];
      expect(newRow.querySelector(".scorecard__player-name").name).toBe(
        "CurrentInnings.OversBowledSearch[2].BowledBy"
      );
      expect(newRow.querySelector(".scorecard__balls").name).toBe(
        "CurrentInnings.OversBowledSearch[2].BallsBowled"
      );
      expect(newRow.querySelector(".scorecard__player-name").id).toBe(
        "CurrentInnings_OversBowledSearch_[2]__Bowler"
      );
      expect(newRow.querySelector("th").id).toBe("over-header--2--");
      expect(
        newRow.querySelector(".scorecard__balls").getAttribute("aria-labelledby")
      ).toBe("over-balls-header over-header--2--");
      expect(
        newRow
          .querySelector(".bowling-scorecard-editor__bowler-label")
          .getAttribute("for")
      ).toBe("CurrentInnings_OversBowledSearch_[2]__BowledBy");
    });

    it("does not change the index of existing rows", () => {
      setUpPage(["Jane", "Sam"]);
      loadScript();

      clickAddOver();

      const rows = document.querySelectorAll("tbody > tr");
      expect(rows[0].querySelector(".scorecard__player-name").name).toBe(
        "CurrentInnings.OversBowledSearch[0].BowledBy"
      );
      expect(rows[1].querySelector(".scorecard__player-name").name).toBe(
        "CurrentInnings.OversBowledSearch[1].BowledBy"
      );
    });

    it("gives each added row the next index", () => {
      setUpPage(["Jane"]);
      loadScript();

      clickAddOver();
      document.querySelectorAll(".scorecard__player-name")[1].value = "Sam";
      document
        .querySelectorAll(".scorecard__player-name")[1]
        .dispatchEvent(new Event("change", { bubbles: true }));
      clickAddOver();

      const rows = document.querySelectorAll("tbody > tr");
      expect(rows.length).toBe(3);
      expect(rows[2].querySelector(".scorecard__player-name").name).toBe(
        "CurrentInnings.OversBowledSearch[2].BowledBy"
      );
    });

    it("sets the ordinal in the bowler label of the new row", () => {
      setUpPage(["Jane", "Sam"]);
      const template = () => document.getElementById("over-template");
      template().innerHTML = template().innerHTML.replace(
        ">bowler<",
        ">[0th] bowler<"
      );
      loadScript();

      clickAddOver();

      const newRow = document.querySelectorAll("tbody > tr")[2];
      expect(
        newRow.querySelector(".bowling-scorecard-editor__bowler-label")
          .textContent
      ).toBe("3rd bowler");
    });

    it("focuses the bowler field in the new row", () => {
      setUpPage(["Jane"]);
      loadScript();

      clickAddOver();

      expect(document.activeElement.name).toBe(
        "CurrentInnings.OversBowledSearch[1].BowledBy"
      );
    });

    it("enables the new row when the bowler is copied from two rows above", () => {
      setUpPage(["Jane", "Sam"]);
      loadScript();

      clickAddOver();

      const newRow = document.querySelectorAll("tbody > tr")[2];
      expect(newRow.querySelector(".scorecard__player-name").value).toBe(
        "Jane"
      );
      expect(newRow.querySelector(".scorecard__balls").disabled).toBe(false);
      expect(
        document.querySelector(".bowling-scorecard-editor__add-over").disabled
      ).toBe(false);
    });

    it("leaves the new row disabled when there is no bowler to copy", () => {
      setUpPage(["Jane"]);
      loadScript();

      clickAddOver();

      const newRow = document.querySelectorAll("tbody > tr")[1];
      expect(newRow.querySelector(".scorecard__player-name").value).toBe("");
      expect(newRow.querySelector(".scorecard__balls").disabled).toBe(true);
      expect(
        document.querySelector(".bowling-scorecard-editor__add-over").disabled
      ).toBe(true);
    });
  });
});
