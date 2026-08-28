sap.ui.define([
    "sap/ui/core/mvc/ControllerExtension",
    "sap/m/MessageToast"
], function (
    ControllerExtension,
    MessageToast
) {
    "use strict";

    return ControllerExtension.extend("project1.ext.controller.ListReportExt", {
        override: {
            onAfterRendering: function () {
                if (document.getElementById("aiFab")) {
                    return;
                }

                const fab = document.createElement("button");
                fab.id = "aiFab";
                fab.innerHTML = "🤖";
                fab.style.position = "fixed";
                fab.style.bottom = "20px";
                fab.style.right = "20px";
                fab.style.width = "70px";
                fab.style.height = "70px";
                fab.style.background = "#0A6ED1";
                fab.style.color = "white";
                fab.style.fontSize = "32px";
                fab.style.border = "#0c1015";
                fab.style.borderRadius = "50%";
                fab.style.zIndex = "999999";
                fab.style.cursor = "pointer";

                document.body.appendChild(fab);
                var that = this;
                fab.onclick = function () {
                    that.openChat();
                };
            }
        },

        openChat: function () {
            var panel = document.getElementById("aiPanel");
            if (panel) {
                panel.remove();
                return;
            }

            panel = document.createElement("div");
            panel.id = "aiPanel";
            panel.className = "aiPanel";

            panel.innerHTML = `
                <div class="aiHeader">
                    🤖 Material Assistant
                    <span id="closeAI" style="float:right;cursor:pointer;font-size:22px;">✖</span>
                </div>

                <div id="chatMessages" class="chatMessages">
                    <div class="botMessage">Hello 👋 How can I help you today?</div>
                </div>

                <div class="chatInputArea">
                    <input id="promptInput" class="chatInput" placeholder="Ask anything..." />
                    <button id="micBtn" title="Voice Input">🎙️</button>
                    <button id="sendBtn">➤</button>
                </div>
            `;

            document.body.appendChild(panel);

            document.getElementById("closeAI").onclick = function () {
                panel.remove();
            };

            const chatMessages = document.getElementById("chatMessages");
            const input = document.getElementById("promptInput");
            const sendBtn = document.getElementById("sendBtn");
            const micBtn = document.getElementById("micBtn");

            // ---- helpers ----
            function scrollChatToBottom() {
                requestAnimationFrame(() => {
                    chatMessages.scrollTop = chatMessages.scrollHeight;
                });
            }

            function addMessage(type, text) {
                const div = document.createElement("div");
                div.className = type === "user" ? "userMessage" : "botMessage";
                div.textContent = text; // safe — no HTML injection
                chatMessages.appendChild(div);
                scrollChatToBottom();
            }

            // initial greeting is already in the panel HTML — scroll to it once
            scrollChatToBottom();

            // ---- enter key sends ----
            input.addEventListener("keydown", function (event) {
                if (event.key === "Enter") {
                    event.preventDefault();
                    sendBtn.click();
                }
            });

            // ---- mic / dictation ----
            micBtn.onclick = function () {
                startDictation();
            };

            function startDictation() {
                if (!('webkitSpeechRecognition' in window)) {
                    sap.m.MessageToast.show("Speech Recognition is not supported.");
                    return;
                }

                const recognition = new webkitSpeechRecognition();
                recognition.lang = "en-US";
                recognition.interimResults = false;
                recognition.maxAlternatives = 1;

                micBtn.classList.add("listening");
                recognition.start();
                sap.m.MessageToast.show("Listening...");

                recognition.onresult = function (event) {
                    const text = event.results[0][0].transcript;
                    input.value = text;
                    sendBtn.click();
                };

                recognition.onerror = function (event) {
                    sap.m.MessageToast.show(event.error);
                };

                recognition.onend = function () {
                    micBtn.classList.remove("listening");
                };
            }

            // ---- send message ----
            sendBtn.onclick = async function () {
                const prompt = input.value.trim();
                if (!prompt) {
                    sap.m.MessageToast.show("Enter prompt");
                    return;
                }

                addMessage("user", prompt);
                input.value = "";
                sendBtn.disabled = true;

                try {
                    const response = await fetch(
                        "/service/materialcreation/createMaterial",
                        {
                            method: "POST",
                            headers: { "Content-Type": "application/json" },
                            body: JSON.stringify({ prompt: prompt })
                        }
                    );

                    const result = await response.json();
                    addMessage("bot", result.value);

                } catch (e) {
                    addMessage("bot", "Server Error");
                } finally {
                    sendBtn.disabled = false;
                }
            };
        },

        onApprove: function () {
            const oTable = this.byId("fe::table::MaterialRequests");
            const oContext = oTable.getSelectedContexts()[0];
            const ID = oContext.getProperty("ID");

            this.getView().getModel().callAction("/approveMaterial", {
                parameterValues: [{ name: "ID", value: ID }],
                success: function () {
                    sap.m.MessageToast.show("Approved");
                    oTable.getBinding("items").refresh();
                }
            });
        },

        onReject: function () {
            const oTable = this.byId("fe::table::MaterialRequests");
            const oContext = oTable.getSelectedContexts()[0];
            const ID = oContext.getProperty("ID");

            this.getView().getModel().callAction("/rejectMaterial", {
                parameterValues: [{ name: "ID", value: ID }],
                success: function () {
                    sap.m.MessageToast.show("Rejected");
                    oTable.getBinding("items").refresh();
                }
            });
        }
    });
});