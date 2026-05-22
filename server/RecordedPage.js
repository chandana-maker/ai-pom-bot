class RecordedPage {
  constructor(page) {
    this.page = page;
  }

  // Locators
  get employeesLink() {
    return this.page.getByText('Employees');
  }

  get searchEmployeeInput() {
    return this.page.getByPlaceholder('Search Employee');
  }

  // This button lacks specific text or an accessible name.
  // It is located solely by its role. If multiple such buttons exist,
  // this locator might be ambiguous and could target the first matching button.
  get unlabeledActionButton() {
    return this.page.getByRole('button');
  }

  pageNumberButton(number) {
    return this.page.getByRole('button', { name: String(number) });
  }

  // Represents the main document body, often used for general clicks
  // or to dismiss overlays/modals by clicking outside specific elements.
  get documentBody() {
    return this.page.getByRole('document');
  }

  get option25() {
    return this.page.getByRole('option', { name: '25' });
  }

  // Actions
  async clickEmployeesLink() {
    await this.employeesLink.click();
  }

  async clickSearchEmployeeInput() {
    await this.searchEmployeeInput.click();
  }

  async fillSearchEmployeeInput(value) {
    await this.searchEmployeeInput.fill(value);
  }

  async clickUnlabeledActionButton() {
    await this.unlabeledActionButton.click();
  }

  async clickPageNumberButton(number) {
    await this.pageNumberButton(number).click();
  }

  async clickDocumentBody() {
    await this.documentBody.click();
  }

  async clickOption25() {
    await this.option25.click();
  }
}
