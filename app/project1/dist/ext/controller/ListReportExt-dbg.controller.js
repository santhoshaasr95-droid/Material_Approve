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
                // console.log("AI Chatbot Loaded");
                // sap.m.MessageToast.show("AI Loaded");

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
                fab.style.background = "blue";
                fab.style.color = "white";
                fab.style.fontSize = "32px";
                fab.style.border = "none";
                fab.style.borderRadius = "50%";
                fab.style.zIndex = "999999";
                fab.style.cursor = "pointer";

                document.body.appendChild(fab);
                var that = this;
                fab.onclick = function () {
                    that.openChat();
                };
                console.log("Button Created");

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

            <span id="closeAI"
                style="float:right;cursor:pointer;font-size:22px;">
                ✖
            </span>

        </div>

        <div id="chatMessages" class="chatMessages">

            <div class="botMessage">
                Hello 👋 How can I help you today?
            </div>

        </div>

        <div class="chatInputArea">

            <input
                id="promptInput"
                class="chatInput"
                placeholder="Ask anything..."
            />
               
              <button id="micBtn" title="Voice Input">
                🎤
              </button> 


            <button id="sendBtn">
                ➤
            </button>

        </div>

    `;

            document.body.appendChild(panel);

            document.getElementById("closeAI").onclick = function () {
                panel.remove();
            };

            
const input = document.getElementById("promptInput");

input.addEventListener("keydown", function (event) {

    if (event.key === "Enter") {

        event.preventDefault();

        document.getElementById("sendBtn").click();

    }

});


document.getElementById("micBtn").onclick = function () {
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

    recognition.start();

    sap.m.MessageToast.show("Listening...");

    recognition.onresult = function (event) {

        const text = event.results[0][0].transcript;

        document.getElementById("promptInput").value = text;

        // Automatically send the message
        document.getElementById("sendBtn").click();
    };

    recognition.onerror = function (event) {
        sap.m.MessageToast.show(event.error);
    };
}




            document.getElementById("sendBtn").onclick = async function () {

                var prompt = document.getElementById("promptInput").value;

                if (!prompt) {
                    sap.m.MessageToast.show("Enter prompt");
                    return;
                }
                document.getElementById("chatMessages").innerHTML +=
                    "<div class='userMessage'>" + prompt + "</div>";

                document.getElementById("promptInput").value = "";

                try {

                    const response = await fetch(
                        "/service/materialcreation/createMaterial",
                        {
                            method: "POST",
                            headers: {
                                "Content-Type": "application/json"
                            },
                            body: JSON.stringify({
                                prompt: prompt
                            })
                        }
                    );

                    const result = await response.json();

                    document.getElementById("chatMessages").innerHTML +=
                        "<div class='botMessage'>" + result.value + "</div>";

                } catch (e) {

                    document.getElementById("chatMessages").innerHTML +=
                        "<div class='botMessage'>Server Error</div>";

                }
                console.log(prompt);

                // Next step: call your CAP action here


            };

        },

        onApprove: function () {

    const oTable = this.byId("fe::table::MaterialRequests");

    const oContext = oTable.getSelectedContexts()[0];

    const ID = oContext.getProperty("ID");

    this.getView().getModel().callAction("/approveMaterial", {

        parameterValues: [
            {
                name: "ID",
                value: ID
            }
        ],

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

        parameterValues: [
            {
                name: "ID",
                value: ID
            }
        ],

        success: function () {

            sap.m.MessageToast.show("Approved");

            oTable.getBinding("items").refresh();

        }

    });

}

    });
});
