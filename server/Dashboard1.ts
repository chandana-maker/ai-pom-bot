import { Locator, Page } from '@playwright/test';

export class InteractionPage {
  readonly page: Page;
  readonly modeDropdownTrigger: Locator;
  readonly daySelector: (dayNumber: string) => Locator;

  constructor(page: Page) {
    this.page = page;
    // Locates the combobox trigger element by its unique ID and role.
    this.modeDropdownTrigger = page.locator('#select-mode[role="combobox"]');
    // Provides a function to locate a specific day within a flatpickr-like date picker.
    // Uses a stable class name and bounded regex for zero-flakiness.
    this.daySelector = (dayNumber: string) =>
      page
        .locator('span.flatpickr-day')
        .filter({ hasText: new RegExp(`^${dayNumber}$`) });
  }

  async clickModeDropdown(): Promise<void> {
    await this.modeDropdownTrigger.click();
  }

  async selectDateDay(dayNumber: string): Promise<void> {
    const dayElement = this.daySelector(dayNumber);
    await dayElement.click();
  }
}
