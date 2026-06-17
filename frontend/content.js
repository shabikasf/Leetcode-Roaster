const body = document.getElementsByTagName('body').length > 0 ? document.getElementsByTagName('body')[0] : "";
const submitBtn = document.querySelector('[data-e2e-locator="console-submit-button"]');
const targetNode = document.getElementById("qd-content");
const descriptionTab = document.querySelector('.flex.w-full.flex-1.flex-col.gap-4.overflow-y-auto.px-4.py-5');
const timer = document.querySelector('.select-none.text-sm.text-sd-brand-lc-orange');
const stopwatch = document.querySelector('.select-none.text-sm.text-sd-blue-400');
const initial_time = stopwatch?.innerText || timer?.innerText || '00:00:00';
const config = { childList: true, attributes: true, characterData: false, subtree: true };
const inputData = {};
let submitted = false;

// 🔍 Description tab data
descriptionTab.querySelector('.group.flex.cursor-pointer')?.click();

inputData.problem_name = document.querySelector('.no-underline.hover\\:text-blue-s')?.innerText || "";
inputData.problem_type = descriptionTab.querySelector('[class="flex gap-1"]')?.childNodes[0]?.innerText || "";
inputData.topics = descriptionTab.querySelector('.overflow-hidden.transition-all')?.innerText || "";
inputData.problem_acceptance = descriptionTab.querySelector('.flex.flex-wrap.items-center.gap-4')?.innerText || "";

// ✅ Submission result extraction
const get_submitted_res = async () => {
    const result = Array.from(
        targetNode.querySelectorAll('.flexlayout__tab')
    ).filter(child => {
        const nested = child.querySelector('.lc-md\\:h-8.flex.h-10.w-full.flex-none.items-center.justify-between.gap-2.border-b.px-2.py-1.border-border-quaternary.dark\\:border-border-quaternary');
        return nested && nested.closest('.flex.h-full.w-full.flex-col.overflow-hidden.rounded');
    });

    if (!result || result.length !== 1) return false;

    const container = result[0];
    let submission_type = container.getElementsByTagName('h3');
    let testcase_passed = "";
    let runtime = "";
    let memory = "";

    if (submission_type.length <= 0) {
        submission_type = container.querySelector('[data-e2e-locator="submission-result"]')?.innerText || "";
        testcase_passed = container.querySelector('[class="text-xs font-normal text-text-tertiary dark:text-text-tertiary"]')?.innerText || "";

        const runtime_memory = container.querySelector('[class="flex w-full gap-3 flex-col"]')?.innerText;
        if (runtime_memory) {
            const idx = runtime_memory.indexOf('Memory');

            runtime = runtime_memory.slice(0, idx).trim().split('\n').join(' ');
            memory = runtime_memory.slice(idx).trim().split('\n').join(' ');
        }
    } else {
        submission_type = submission_type[0]?.innerText || "";
        testcase_passed = container.querySelector('[class="text-xs font-normal text-text-tertiary dark:text-text-tertiary"]')?.innerText || "";
    }

    // ✅ Validate that we have meaningful data
    const hasData = submission_type && submission_type.trim() !== "" && 
                    submission_type !== "undefined";

    if (!hasData) {
        console.log("Waiting for data... current submission_type:", submission_type);
        return false;
    }

    console.log(
        "tabs:",
        targetNode.querySelectorAll('.flexlayout__tab').length
    );

    console.log(
        "submission result:",
        targetNode.querySelector('[data-e2e-locator="submission-result"]')
    );

    const final_time = stopwatch?.innerText || timer?.innerText || "00:00:00";

    inputData.submission_type = submission_type;
    inputData.testcase_passed = testcase_passed;
    inputData.runtime = runtime;
    inputData.memory = memory;
    inputData.initial_time = initial_time;
    inputData.final_time = final_time;

    
    return true;
};

// ✅ Polling function - more reliable than MutationObserver for async loaded content
const waitForResultData = async (maxWaitMs = 10000) => {
    const startTime = Date.now();
    const pollInterval = 200; // Check every 200ms

    return new Promise((resolve, reject) => {
        const poll = setInterval(async () => {
            const elapsed = Date.now() - startTime;
            
            if (elapsed > maxWaitMs) {
                clearInterval(poll);
                reject(new Error("Timeout: Result data did not load"));
                return;
            }

            const success = await get_submitted_res();
            
            if (success) {
                clearInterval(poll);
                resolve();
            }
        }, pollInterval);
    });
};

// ✅ Main observer - watches for the result tab to appear
const observer = new MutationObserver(() => {
    if (submitted === true) {
        observer.disconnect(); 

        // Wait for the result container to appear
        const resultObserver = new MutationObserver(async (mutations, obs) => {
            const resultEl = Array.from(targetNode.querySelectorAll('.flexlayout__tab')).filter(tab =>
                tab.offsetParent !== null && 
                tab.querySelector('.lc-md\\:h-8.flex.h-10.w-full.flex-none.items-center.justify-between.gap-2.border-b.px-2.py-1.border-border-quaternary.dark\\:border-border-quaternary')
            );

            if (resultEl && resultEl.length > 0) {
                obs.disconnect(); // Container exists
                
                console.log("Result container found, waiting for data to load...");
                
                try {
                    // ✅ Wait for the data to actually populate
                    await waitForResultData();

                    const data = buildPayload(inputData)

                    showLoadingPopup();
                    
                    const roast = await getRoast(data)

                    console.log("Data loaded successfully!");
                    showRoastPopup(roast)
                } catch (error) {
                    console.error(error);
                    showRoastPopup(error.message);
                } finally {
                    submitted = false;
                }
            }
        });

        resultObserver.observe(targetNode, { childList: true, subtree: true });
    }
});

function showLoadingPopup() {
    showRoastPopup("Analyzing your coding crimes...");
}

function showRoastPopup(roast) {
    document.getElementById("lc-extension-popup-root")?.remove();

    const host = document.createElement("div");
    host.id = "lc-extension-popup-root";

    document.body.appendChild(host);

    const shadow = host.attachShadow({ mode: "open" });

    shadow.innerHTML = `
        <style>
            * {
                box-sizing: border-box;
            }

            .overlay {
                position: fixed;
                inset: 0;
                background: rgba(0,0,0,.65);
                display: flex;
                justify-content: center;
                align-items: center;
                z-index: 2147483647;
                font-family:
                    -apple-system,
                    BlinkMacSystemFont,
                    "Segoe UI",
                    sans-serif;
            }

            .modal {
                width: 500px;
                max-width: 90vw;
                background: #282828;
                border: 1px solid #3f3f46;
                border-radius: 16px;
                overflow: hidden;
                color: white;
            }

            .header {
                padding: 16px 20px;
                border-bottom: 1px solid #3f3f46;
                font-weight: 600;
                color: #ffa116;
            }

            .body {
                padding: 24px;
            }

            .roast {
                font-size: 18px;
                line-height: 1.8;
                color: #f3f4f6;
            }

            .footer {
                padding: 16px 20px;
                border-top: 1px solid #3f3f46;
                display: flex;
                justify-content: flex-end;
            }

            button {
                background: #ffa116;
                color: white;
                border: none;
                padding: 8px 16px;
                border-radius: 8px;
                cursor: pointer;
                font-weight: 600;
            }

            button:hover {
                opacity: .9;
            }
        </style>

        <div class="overlay">
            <div class="modal">
                <div class="header">
                    🔥 LeetRoast
                </div>

                <div class="body">
                    <p class="roast">${roast}</p>
                </div>

                <div class="footer">
                    <button>Close</button>
                </div>
            </div>
        </div>
    `;

    const close = () => host.remove();

    shadow.querySelector("button")
        .addEventListener("click", close);

    shadow.querySelector(".overlay")
        .addEventListener("click", (e) => {
            if (e.target.classList.contains("overlay")) {
                close();
            }
        });
}

function buildPayload(inputData) {
    function parseTime(t) {
        const [h, m, s] = t.split(":").map(Number);
        return h * 3600 + m * 60 + s;
    }

    function parseRuntime(runtime) {
        if (!runtime) return null;
        return parseFloat(runtime.replace("ms", "").trim());
    }

    function parseMemory(memory) {
        if (!memory) return null;
        return parseFloat(memory.replace("MB", "").trim());
    }

    function parseTopics(topics) {
        if (!topics) return [];
        return topics
            .split("\n")
            .map(t => t.trim())
            .filter(Boolean);
    }

    return {
        problem_name: inputData.problem_name,
        difficulty: inputData.problem_type,
        topics: parseTopics(inputData.topics),

        submission_type: inputData.submission_type,

        runtime_ms: parseRuntime(inputData.runtime),
        memory_mb: parseMemory(inputData.memory),

        time_taken_seconds:
            parseTime(inputData.final_time) -
            parseTime(inputData.initial_time),
    };
}

async function getRoast(inputData) {
    try {
        const response = await fetch(
            "http://127.0.0.1:8000/roast",
            {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify(inputData),
            }
        );

        if (!response.ok) {
            throw new Error(`API Error: ${response.status}`);
        }

        const data = await response.json();

        return data.roast;
    } catch (err) {
        console.error(err);

        return "Couldn't roast you right now. Consider yourself lucky.";
    }
}

// 👂 Watch for changes in qd-content
observer.observe(targetNode, config);




submitBtn.addEventListener('click', async () => {
    setTimeout(async () => {
        try {
            await waitForResultData(10000);
            showLoadingPopup();
            const data = buildPayload(inputData)
            const roast = await getRoast(data)
            showRoastPopup(roast)
        } catch (err) {
            console.error(err);
        }
    }, 7000);
});