import { Locator, Page } from "@playwright/test";

export class MyDashboardPage {
  readonly page: Page;

  // Mode Select Box (Combobox)
  readonly modeSelectBox: Locator; // The interactive combobox element

  // Date Input Field
  readonly dateInput: Locator; // The input element for the date
  readonly dateInputPlaceholder: Locator; // The placeholder element token for the date input

  constructor(page: Page) {
    this.page = page;

    // Mode Select Box (Combobox)
    // Located by its stable ID and role. The text 'BestPeers' is its initial displayed value.
    this.modeSelectBox = page.locator('#select-mode[role="combobox"]');

    // Date Input Field
    // Located by its stable placeholder text, as the ID is dynamic.
    this.dateInput = page.getByPlaceholder("Select Date");
    this.dateInputPlaceholder = page.getByPlaceholder("Select Date");
  }

  /**
   * Clicks the mode select box and then selects an option from the dropdown.
   * @param mode The text of the option to select (e.g., 'BestPeers', 'Other Mode').
   */
  async selectMode(mode: string): Promise<void> {
    await this.modeSelectBox.click();
    // Assuming options appear as list items or similar with 'option' role
    // after clicking the combobox. This is a common pattern for UI frameworks.
    await this.page
      .getByRole("option", { name: new RegExp(`^${mode}$`) })
      .click();
  }

  /**
   * Enters a date into the date input field.
   * @param date The date string to enter (e.g., '22/05/2026').
   */
  async enterDate(date: string): Promise<void> {
    await this.dateInput.click();
    await this.dateInput.fill(date);
  }
}
