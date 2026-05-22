import dotenv from "dotenv";
import express from "express";
import type { Request, Response } from "express";
import cors from "cors";
import fs from "fs";
import { GoogleGenerativeAI } from "@google/generative-ai";
import * as prettier from "prettier";

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json());

if (!process.env.GEMINI_API_KEY) {
  console.error("❌ Missing GEMINI_API_KEY in .env file");
  process.exit(1);
}

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });

interface GeneratePomRequest {
  pageName: string;
  uiActions: any[];
  apiActions: any[];
}

app.post(
  "/generate-pom",
  async (req: Request<{}, {}, GeneratePomRequest>, res: Response) => {
    try {
      const { pageName, uiActions, apiActions } = req.body;
      const formattedName = pageName
        .replace(/[^a-zA-Z0-9]/g, "")
        .replace(/^\w/, (c) => c.toUpperCase());

      // =========================================================================
      // 1. GENERATE HYPER-GRANULAR, ZERO-INDEX, NON-FLAKY UI POM
      // =========================================================================
      const uiPrompt = `
            You are an expert Playwright SDET writing in TypeScript.
            Generate a completely non-flaky, structural Page Object Model class using parent-scoped tree selectors.

            STRICT ZERO-FLAKINESS & ELEMENT SELECTION RULES:
            1. STRICT BAN ON POSITIONAL METHODS: You are absolutely FORBIDDEN from using '.first()', '.last()', '.nth()', or index numbers. These break instantly when dynamic lists shuffle.
            2. CONTEXTUAL PARENT SCOPING (CHROME DEVTOOLS INSPECTOR): If an element lives inside a table row ('insideRow': true), modal, or card, do not locate it globally. Isolate the parent container first by using a unique sibling cell value found in 'anchorText' (like a username or timestamp), then chain down to the targeted cell element.
               - Example: page.locator('tr').filter({ hasText: 'Chandana S R' }).locator('p').filter({ hasText: /^Cafe OUT 2$/ })
            3. NO DYNAMIC CLASS HASHES: Never use auto-generated framework class hashes (e.g., 'div.mui-15j76c0', '.css-28xa92', '.mui-3eyvk'). Strip them away and use clean tag names, accessibility roles, placeholders, or stable framework components.
            4. BOUNDED STRING REGEX: Always wrap cell shortcodes, dates, or digits in exact bounds regular expressions (e.g., hasText: /^Cafe OUT 2$/) to prevent multi-match strict mode exceptions.
            5. HYPER-GRANULAR FIELDS BREAKDOWN: For EVERY unique field or input container, declare separate, individual class properties for:
               - The field label component (e.g., 'emailLabel: Locator;') using text filters.
               - The input box locator element (e.g., 'emailInput: Locator;') using names, IDs, or stable types.
               - The placeholder element token (e.g., 'emailInputPlaceholder: Locator;') using getByPlaceholder().
               - The validation alert warning element (e.g., 'emailIsRequired: Locator;') using alerts or descriptive text filters.
            6. CONSTRUCTOR PATTERN: Declare properties right at the top layer using 'readonly fieldName: Locator;', then initialize all of them cleanly inside the constructor method.
            7. DESCRIPTIVE METHOD ACTIONS: Place parameterized action blocks below the constructor (e.g., enterEmail, selectBranch, toggleVisibility). Use explicit return type annotations (: Promise<void>).
            8. OUTPUT FORMAT: Return ONLY the clean valid TypeScript code text content. Do not include markdown wraps or code block symbols.

            TARGET FORMAT STRUCTURAL BLUEPRINT TO RESEMBLE:
            import { Locator, Page } from '@playwright/test';

            export class ${formattedName}Page {
                readonly page: Page;
                readonly emailLabel: Locator;
                readonly emailInput: Locator;
                readonly emailInputPlaceholder: Locator;
                readonly emailIsRequired: Locator;

                constructor(page: Page) {
                    this.page = page;
                    this.emailLabel = page.locator('label').filter({ hasText: 'Email' });
                    this.emailInput = page.locator('input[name="email"]');
                    this.emailInputPlaceholder = page.getByPlaceholder("Enter your email");
                    this.emailIsRequired = page.locator('[role="alert"]').filter({ hasText: 'This field is required' });
                }

                async enterEmail(email: string): Promise<void> {
                    await this.emailInput.click();
                    await this.emailInput.fill(email);
                }
            }

            --- CAPTURED USER INTERACTIONS TELEMETRY STREAM ---
            ${JSON.stringify(uiActions, null, 2)}
        `;

      console.log(
        `🤖 Compiling hyper-granular, zero-index fields for [${formattedName}Page]...`,
      );
      const uiResult = await model.generateContent(uiPrompt);
      let uiCode = uiResult.response
        .text()
        .replace(/```typescript/g, "")
        .replace(/```javascript/g, "")
        .replace(/```/g, "");

      const formattedUiCode = await prettier.format(uiCode, {
        parser: "typescript",
        singleQuote: true,
        trailingComma: "es5",
      });

      const uiFileName = `${formattedName}.ts`;
      fs.writeFileSync(uiFileName, formattedUiCode);
      console.log(`✅ Rock-Solid Structural UI POM Formatted: ${uiFileName}`);

      // =========================================================================
      // 2. GENERATE ENV-BOUND HIGH-SECURITY API POM CLIENT
      // =========================================================================
      let apiGenerated = false;
      const apiFileName = `${formattedName}Api.ts`;

      if (apiActions && apiActions.length > 0) {
        const apiPrompt = `
              You are an expert Playwright API Test Automation Engineer writing in TypeScript.
              Generate a highly professional, structured API client component wrapper class that maps directly to the captured endpoint telemetry logs.
  
              STRICT API RULES:
              1. IMPORTS: Include exactly 'import { APIRequestContext } from "@playwright/test";' and 'import dotenv from "dotenv";' at the very top. Include 'dotenv.config();' right after the imports.
              2. INLINE CONSTRUCTOR: Match this parameter injection template format exactly: 'constructor(private request: APIRequestContext) {}'
              3. ENVIRONMENT VARIABLE ROUTES: Do not hardcode domain string prefixes inside your methods. Isolate the endpoint paths and append them to an environment variable prefix path: 'const url = \`\${process.env.API_URL}/api/v1/...\`;'
              4. COMPREHENSIVE SECURITY HEADERS: Every request method must declare detailed configuration options tracking standard modern request headers:
                 - 'Accept': 'application/json, text/plain, */*'
                 - 'Content-Type': 'application/json'
                 - 'Origin': process.env.BASE_URL || ''
                 - 'Referer': \`\${process.env.BASE_URL}/\` || ''
              5. STABILITY BLOCK: Always declare 'maxRedirects: 0' within the network options payload to prevent script crashes from unexpected HTML server redirect payloads.
              6. OUTPUT FORMAT: Return ONLY the clean valid code text content without markdown wrappers or code fences.

              TARGET FORMAT STRUCTURAL API BLUEPRINT:
              import { APIRequestContext } from '@playwright/test';
              import dotenv from 'dotenv';

              dotenv.config();

              export class ${formattedName}Api {
                constructor(private request: APIRequestContext) {}

                async login(email: string, password: string) {
                  const url = \`\${process.env.API_URL}/api/v1/auth/login\`;
                  return await this.request.post(url, {
                    data: { email, password },
                    headers: {
                      'Accept': 'application/json, text/plain, */*',
                      'Content-Type': 'application/json',
                      'Origin': process.env.BASE_URL || '',
                      'Referer': \`\${process.env.BASE_URL}/\` || '',
                    },
                    maxRedirects: 0,
                  });
                }
              }
              
              --- INTERCEPTED NETWORK API LOG DATA ---
              ${JSON.stringify(apiActions, null, 2)}
          `;

        console.log(
          `🤖 Compiling stable endpoint client API POM for [${formattedName}Api]...`,
        );
        const apiResult = await model.generateContent(apiPrompt);
        let apiCode = apiResult.response
          .text()
          .replace(/```typescript/g, "")
          .replace(/```javascript/g, "")
          .replace(/```/g, "");

        const formattedApiCode = await prettier.format(apiCode, {
          parser: "typescript",
          singleQuote: true,
          trailingComma: "es5",
        });

        fs.writeFileSync(apiFileName, formattedApiCode);
        console.log(`✅ Production API Client POM Created: ${apiFileName}`);
        apiGenerated = true;
      }

      res.status(200).json({
        message: "TypeScript Assets generated successfully!",
        uiFile: uiFileName,
        apiFile: apiGenerated ? apiFileName : null,
      });
    } catch (error: any) {
      console.error("❌ Generation failure:", error.message || error);
      res.status(500).json({ error: "Compilation fault." });
    }
  },
);

const PORT = 3000;
app.listen(PORT, () => {
  console.log(
    `🤖 Anti-Flakiness Zero-Index POM Assembly Server listening on http://localhost:${PORT}`,
  );
});
