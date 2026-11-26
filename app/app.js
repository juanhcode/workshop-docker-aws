// Lee la configuración que generó el contenedor al iniciar (config.js)
const config = Object.assign(
  { entorno: "Sin contenedor", hostname: "—", version: "dev", iniciado: "" },
  window.APP_CONFIG || {}
);

document.getElementById("entorno").textContent = config.entorno;
document.getElementById("hostname").textContent = config.hostname;
document.getElementById("version").textContent = config.version;
document.getElementById("iniciado").textContent = config.iniciado
  ? new Date(config.iniciado).toLocaleString("es-CO")
  : "—";

// Resalta en el recorrido el entorno actual (Local → EC2 → ECS)
const entorno = config.entorno.toLowerCase();
const paso = /ecs|fargate/.test(entorno) ? "ecs" : /ec2/.test(entorno) ? "ec2" : "local";
document.querySelector(`.journey li[data-step="${paso}"]`).classList.add("activo");
document.title = `${config.entorno} · Workshop Docker → AWS`;

// Botón "¡Lo logré!": confeti + contador guardado en el navegador
const contador = document.getElementById("contador");
let clics = Number(localStorage.getItem("logros") || 0);
const pintarContador = () => {
  contador.textContent = clics ? `Lo has celebrado ${clics} ${clics === 1 ? "vez" : "veces"}` : "";
};
pintarContador();

document.getElementById("logro").addEventListener("click", () => {
  clics += 1;
  localStorage.setItem("logros", clics);
  pintarContador();
  const colores = ["#ff9900", "#1d63ed", "#4cc3ff", "#3ddc84", "#ffffff"];
  for (let i = 0; i < 80; i++) {
    const p = document.createElement("span");
    p.className = "confeti";
    p.style.left = Math.random() * 100 + "vw";
    p.style.background = colores[i % colores.length];
    p.style.animationDuration = 1.8 + Math.random() * 1.8 + "s";
    p.style.animationDelay = Math.random() * 0.4 + "s";
    document.body.appendChild(p);
    setTimeout(() => p.remove(), 4200);
  }
});
