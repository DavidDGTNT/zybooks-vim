
console.log("[zyBooks Vim] Script loaded");

async function getMonaco() {
    if (location.hostname === "zystudio.zybooks.com") {
        for (let i = 0; i < 100; i++) {
            if (window.monaco?.editor?.getEditors) {
                return window.monaco;
            }

            await new Promise(resolve =>
                setTimeout(resolve, 200)
            );
        }

        throw new Error("Timed out waiting for zyStudio Monaco");
    }

    return window.require(
        "zycommon-web/utils/monaco-loader"
    ).default.load();
}

async function main() {
    const monaco = await getMonaco();

    const MonacoVim = loadMonacoVim(monaco);
    const attached = new WeakSet();

    console.log("[zyBooks Vim] Monaco loaded");

    const style = document.createElement("style");
    
    style.textContent = `
        .zybooks-vim-status {
            display: block;
            position: relative;
            box-sizing: border-box;
            width: 100%;
            min-height: 22px;
            font-family: monospace;
            font-size: 12px;
            padding: 4px 8px;
            background: #f0f0f0;
            color: #222;
            border-top: 1px solid #ccc;
        }
    
        .zybooks-vim-status input {
            background: inherit;
            color: inherit;
            font: inherit;
        }
    `;

    document.head.appendChild(style);

    function attachVim(editor) {
        if (attached.has(editor)) return;

        const node = editor.getDomNode();

        if (!node?.isConnected) return;
        if (editor.getRawOptions().readOnly !== false) return;

        const statusBar = document.createElement("div");

	statusBar.className = "zybooks-vim-status";

        if (location.hostname === "zystudio.zybooks.com") {
            const panel = node.closest(".code-pad-editor-window-container");
            const loader = panel?.querySelector("tui-loader");
        
            if (panel && loader) {
                panel.style.display = "flex";
                panel.style.flexDirection = "column";
        
                loader.style.height = "auto";
                loader.style.flex = "1 1 0";
                loader.style.minHeight = "0";
        
                statusBar.style.flex = "0 0 auto";
                panel.appendChild(statusBar);
        
                requestAnimationFrame(() => editor.layout());
            } else {
                node.parentElement.after(statusBar);
            }
        } else {
            node.parentElement.after(statusBar);
        }

        try {
            const vim = MonacoVim.initVimMode(editor, statusBar);

            attached.add(editor);

            editor.onDidDispose(() => {
                vim.dispose();
                statusBar.remove();
            });

            console.log("[zyBooks Vim] Attached:", editor.getId());
        } catch (error) {
            statusBar.remove();
            console.error("[zyBooks Vim] Attachment failed:", error);
        }
    }

    function scanEditors() {
        monaco.editor.getEditors().forEach(attachVim);
    }

    // Handle newly created editors.
    monaco.editor.onDidCreateEditor(editor => {
        console.log("[zyBooks Vim] Editor created:", editor.getId());

        setTimeout(() => attachVim(editor), 100);
    });

    // Handle editors that already exist.
    scanEditors();

    // Catch editors that become attached to the DOM later.
    const observer = new MutationObserver(scanEditors);

    observer.observe(document.body, {
        childList: true,
        subtree: true
    });

    console.log("[zyBooks Vim] Watching for editors");
}

main().catch(error => {
    console.error("[zyBooks Vim]", error);
});

