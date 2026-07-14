async function send() {

  const input = document.getElementById("input");
  const question = input.value;

  if (!question) return;

  addMessage("user", question);

  const res = await fetch("/service/materialcreation/askMaterial", {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify({ question })
  });

  const data = await res.json();

  addMessage("bot", data.answer);

  input.value = "";
}

function addMessage(type, text) {

  const div = document.createElement("div");
  div.className = type;
  div.innerText = text;

  document.getElementById("chatBox").appendChild(div);

  document.getElementById("chatBox").scrollTop =
    document.getElementById("chatBox").scrollHeight;
}


