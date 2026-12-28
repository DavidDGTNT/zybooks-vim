
import { readFile, writeFile, mkdir } from "node:fs/promises";

const bundle = await readFile(
    "node_modules/monaco-vim/dist/monaco-vim.umd.js",
    "utf8"
);

const source = await readFile("src/index.js", "utf8");

const { version } = JSON.parse(
    await readFile("package.json", "utf8")
);

const metadata = `// ==UserScript==
// @name         zyBooks Vim
// @version      ${version}
// @license      MIT
// @homepageURL  https://github.com/DavidDGTNT/zybooks-vim
// @supportURL   https://github.com/DavidDGTNT/zybooks-vim/issues
// @updateURL    https://github.com/DavidDGTNT/zybooks-vim/releases/latest/download/zybooks-vim.user.js
// @downloadURL  https://github.com/DavidDGTNT/zybooks-vim/releases/latest/download/zybooks-vim.user.js
// @description  Vim keybindings for zyBooks Monaco editors
// @match        https://learn.zybooks.com/*
// @match        https://zystudio.zybooks.com/*
// @grant        none
// @inject-into  page
// @run-at       document-idle
// ==/UserScript==`;

const licenseFiles = [
    ["zyBooks Vim", "LICENSE"],
    ["Monaco-Vim", "node_modules/monaco-vim/LICENSE"],
    ["CodeMirror", "node_modules/monaco-vim/LICENSE.codemirror.txt"],
    ["Monaco Editor", "node_modules/monaco-editor/LICENSE"],
    ["Monaco Editor Third-Party Notices",
        "node_modules/monaco-editor/ThirdPartyNotices.txt"]
];

const notices = await Promise.all(
    licenseFiles.map(async ([name, path]) =>
        `${name}\n${"=".repeat(name.length)}\n\n` +
        await readFile(path, "utf8")
    )
);

const licenseComment = notices
    .join("\n\n")
    .split("\n")
    .map(line => "// " + line)
    .join("\n");

const output = `${metadata}

${licenseComment}

(function () {
    "use strict";

    function loadMonacoVim(monaco) {
        const module = { exports: {} };
        const exports = module.exports;

        function require(name) {
            if (name === "monaco-editor/esm/vs/editor/editor.api") {
                return monaco;
            }

            throw new Error("Unexpected dependency: " + name);
        }

        ${bundle.replace(/^\/\/# sourceMappingURL=.*$/gm, "")}

        return module.exports;
    }

    ${source}
})();
`;

await mkdir("dist", { recursive: true });
await writeFile("dist/zybooks-vim.user.js", output);

console.log("Built dist/zybooks-vim.user.js");

