const socket = new WebSocket('ws://localhost:3000');

const username = prompt("Enter your name:");
const color = '#' + Math.floor(Math.random() * 16777215).toString(16);

socket.onopen = () => {
  console.log('Connected to server');
};

socket.onmessage = ({ data }) => {
  const msg = JSON.parse(data);

  const el = document.createElement('li');
  el.innerHTML = `<strong style="color:${msg.color}">${msg.name}:</strong> ${msg.text}`;

  document.querySelector('ul').appendChild(el);
};

socket.onerror = (error) => {
  console.error('WebSocket error:', error);
};

document.querySelector('button').onclick = () => {
  const input = document.querySelector('input');
  const text = input.value.trim();

  if (text && socket.readyState === WebSocket.OPEN) {
    socket.send(JSON.stringify({ name: username, color, text }));
    input.value = '';
  }
};
