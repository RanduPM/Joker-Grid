let turno = "X";
let tablero = Array(16).fill("");
let modo = "clasico";
let tiempoRestante = 10;
let intervalo;
let juegoTerminado = false;
let puntosX = 0; // Usaremos estas variables
let puntosO = 0;
let casillasBloqueadas = []; 
let origenMover = null;      
let comodines = {
  X: [],
  O: []
};
let comodinActivo = null;
let turnoExtra = false;
let esPrimeraCarga = true;

const contenedor = document.getElementById("tablero");
const turnoTexto = document.getElementById("turno");
const tiempoTexto = document.getElementById("tiempo");
const sonidos = {
    click: new Audio('https://assets.mixkit.co/active_storage/sfx/2571/2571-preview.mp3'),
    ganar: new Audio('https://assets.mixkit.co/active_storage/sfx/1435/1435-preview.mp3'),
    musica: new Audio('https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3') // Ejemplo de música
};

sonidos.musica.loop = true;
sonidos.musica.volume = 0.05; 

// --- MENU ---
function iniciarJuego(tipo) {
  const menu = document.getElementById("menu");
  const juego = document.getElementById("juego");
  const tiempoUI = document.getElementById("tiempo");

  // Reset de seguridad del cronómetro
  if (intervalo) {
      clearInterval(intervalo);
      intervalo = null;
  }

  // Música
  if(typeof sonidos !== 'undefined') {
      sonidos.musica.play().catch(e => console.log("Audio esperando interacción"));
  }

  // Transición de salida del menú
  menu.classList.add("fade-out");

  setTimeout(() => {
    modo = tipo;
    asignarComodines();
    
    menu.style.display = "none";
    menu.classList.remove("fade-out");
    juego.classList.add("juego-visible");

    // LÓGICA DEL CRONÓMETRO: Solo aparece en rápido
    if (modo === "rapido") {
      tiempoUI.style.display = "inline-block";
      iniciarTemporizador();
    } else {
      tiempoUI.style.display = "none";
    }
    esPrimeraCarga = true; 
    crearTablero();
  }, 500);
}

// --- TABLERO ---
function crearTablero() {
    contenedor.innerHTML = "";
    
    for (let i = 0; i < 16; i++) {
        const celda = document.createElement("div");
        celda.classList.add("casilla");

        // Animación solo si es la carga inicial de la ronda
        if (esPrimeraCarga) {
            celda.classList.add("casilla-animada");
            celda.style.animationDelay = `${i * 0.05}s`;
        }

        const estaBloqueada = casillasBloqueadas.some(b => b.indice === i);

        if (estaBloqueada) {
            celda.style.backgroundColor = "#444"; 
            celda.textContent = "🚫";
            celda.style.cursor = "not-allowed";
        } else if (tablero[i] !== "") {
            celda.textContent = tablero[i];
            celda.classList.add(tablero[i].toLowerCase());
        }

        celda.addEventListener("click", () => {
            if(typeof sonidos !== 'undefined') sonidos.click.play();
            esPrimeraCarga = false; // Desactivar cascada para actualizaciones de turnos
            jugar(i, celda);
        });

        contenedor.appendChild(celda);
    }
}

function jugar(i, celda) {
  if (juegoTerminado) return;
  if (casillasBloqueadas.some(b => b.indice === i)) return;

  // ACCIÓN DE BLOQUEAR
  if (comodinActivo === "bloqueo") {
    if (tablero[i] === "") {
      casillasBloqueadas.push({ indice: i, expira: 1 }); 
      consumirComodin("bloqueo");
      comodinActivo = null;
      crearTablero(); 
      mostrarComodines();
      turnoTexto.textContent = "Turno: " + turno + " (¡Bloqueado! Pon tu ficha)";
    }
    return;
  }

  // MOVER
  if (comodinActivo === "mover") {
    if (origenMover === null) {
      if (tablero[i] === turno) {
        origenMover = i;
        celda.style.border = "3px solid #00ffcc";
      }
      return;
    } else {
      if (tablero[i] === "") {
        tablero[origenMover] = "";
        tablero[i] = turno;
        consumirComodin("mover");
        comodinActivo = null;
        origenMover = null;
        crearTablero();
        mostrarComodines();
        turnoTexto.textContent = "Turno: " + turno + " (¡Movido! Pon tu ficha)";
      }
      return;
    }
  }

  // REEMPLAZO
  if (comodinActivo === "reemplazo") {
    if (tablero[i] !== "" && tablero[i] !== turno) {
      tablero[i] = turno;
      consumirComodin("reemplazo");
      comodinActivo = null;
      crearTablero();
      mostrarComodines();
      const lineaGanadora = ganador();
      if (lineaGanadora) return manejarVictoria(lineaGanadora);
      cambiarTurno();
    }
    return;
  }

  if (tablero[i] !== "") return;

  // JUGADA NORMAL
  tablero[i] = turno;
  celda.textContent = turno;
  celda.classList.add(turno.toLowerCase());
  celda.classList.add("animar");

  const lineaGanadora = ganador();
  if (lineaGanadora) return manejarVictoria(lineaGanadora);
  if (!tablero.includes("")) return manejarEmpate();

  cambiarTurno();
}

// --- MANEJO DE RESULTADOS ---
function manejarVictoria(linea) {
  mostrarVictoria(linea);
  juegoTerminado = true;

  if (turno === "X") puntosX++;
  else puntosO++;

  actualizarMarcador();

  setTimeout(() => {
    if (puntosX === 2 || puntosO === 2) {
      alert("🏆 Ganador final: " + turno);
      location.reload();
    } else {
      alert("Ronda ganada por " + turno);
      nuevaRonda();
    }
  }, 700);
}

function manejarEmpate() {
  juegoTerminado = true;
  animarEmpate();
  setTimeout(() => {
    alert("Empate");
    nuevaRonda();
  }, 500);
}

function actualizarMarcador() {
    const scoreX = document.getElementById("score-x");
    const scoreO = document.getElementById("score-o");
    
    if (scoreX && scoreO) {
        // Animación si el puntaje cambió
        if (parseInt(scoreX.textContent) !== puntosX) {
            scoreX.parentElement.classList.add("score-up");
            setTimeout(() => scoreX.parentElement.classList.remove("score-up"), 500);
        }
        if (parseInt(scoreO.textContent) !== puntosO) {
            scoreO.parentElement.classList.add("score-up");
            setTimeout(() => scoreO.parentElement.classList.remove("score-up"), 500);
        }

        scoreX.textContent = puntosX;
        scoreO.textContent = puntosO;
    }
}

// --- TURNOS ---
function cambiarTurno() {
  if (comodinActivo === "doble" && !turnoExtra) {
    turnoExtra = true;
    consumirComodin("doble");
    comodinActivo = null; 
    mostrarComodinActivo();
    return;
  }

  casillasBloqueadas = casillasBloqueadas.map(b => {
    return { ...b, expira: b.expira - 1 };
  }).filter(b => b.expira >= 0);

  turnoExtra = false;
  comodinActivo = null;
  origenMover = null;

  turno = turno === "X" ? "O" : "X";
  
  crearTablero(); 
  mostrarComodinActivo();
  mostrarComodines();

  // SOLO REINICIAR TIEMPO EN MODO RÁPIDO
  if (modo === "rapido") {
      reiniciarTiempo();
  }
}

// --- TEMPORIZADOR ---
function iniciarTemporizador() {
  tiempoRestante = 10;
  intervalo = setInterval(() => {
    tiempoRestante--;
    tiempoTexto.textContent = "Tiempo: " + tiempoRestante;
    if (tiempoRestante === 0) cambiarTurno();
  }, 1000);
}

function reiniciarTiempo() { tiempoRestante = 10; }

// --- LÓGICA DE GANADOR ---
function ganador() {
  const lineas = [
    [0,1,2,3],[4,5,6,7],[8,9,10,11],[12,13,14,15],
    [0,4,8,12],[1,5,9,13],[2,6,10,14],[3,7,11,15],
    [0,5,10,15],[3,6,9,12]
  ];
  for (let linea of lineas) {
    if (linea.every(i => tablero[i] === turno)) return linea;
  }
  return null;
}

function mostrarVictoria(linea) {
  const casillas = document.querySelectorAll(".casilla");
  linea.forEach(i => casillas[i].classList.add("ganadora"));
}

function nuevaRonda() {
  tablero = Array(16).fill(""); 
  juegoTerminado = false;
  comodinActivo = null;
  turnoExtra = false;
  casillasBloqueadas = [];
  turno = "X";
  turnoTexto.textContent = "TURNO: X";
  
  esPrimeraCarga = true; 
  crearTablero(); 
  mostrarComodines();
}

function animarEmpate() {
  const tableroUI = document.getElementById("tablero");
  tableroUI.classList.add("empate");
  setTimeout(() => tableroUI.classList.remove("empate"), 500);
}

// --- COMODINES ---
function asignarComodines() {
  const lista = ["doble", "reemplazo", "bloqueo", "mover"];
  comodines.X = [];
  comodines.O = [];
  while (comodines.X.length < 2) {
    let r = lista[Math.floor(Math.random() * lista.length)];
    if (!comodines.X.includes(r)) comodines.X.push(r);
  }
  while (comodines.O.length < 2) {
    let r = lista[Math.floor(Math.random() * lista.length)];
    if (!comodines.O.includes(r)) comodines.O.push(r);
  }
  mostrarComodines();
}

function mostrarComodines() {
    const contenedorX = document.getElementById("cartas-X");
    const contenedorO = document.getElementById("cartas-O");
    if (!contenedorX || !contenedorO) return;

    contenedorX.innerHTML = "";
    contenedorO.innerHTML = "";

    const extensiones = { "doble": "png", "reemplazo": "jpg", "bloqueo": "jpg", "mover": "jpg" };

    comodines.X.forEach(tipo => {
        contenedorX.appendChild(crearElementoCarta(tipo, "X", `assets/carta_${tipo}.${extensiones[tipo]}`));
    });
    comodines.O.forEach(tipo => {
        contenedorO.appendChild(crearElementoCarta(tipo, "O", `assets/carta_${tipo}.${extensiones[tipo]}`));
    });
}

function crearElementoCarta(tipo, jugador, rutaImagen) {
    const div = document.createElement("div");
    div.className = `carta-comodin ${comodinActivo === tipo && turno === jugador ? 'activa' : ''}`;
    div.innerHTML = `
        <img src="${rutaImagen}" class="imagen-carta-comodin">
        <span class="nombre-carta">${tipo}</span>
    `;
    div.onclick = () => usarComodin(tipo, jugador);
    return div;
}

function usarComodin(tipo, jugador) {
  if (juegoTerminado || jugador !== turno || !comodines[jugador].includes(tipo)) return;
  comodinActivo = (comodinActivo === tipo) ? null : tipo;
  mostrarComodinActivo();
  mostrarComodines(); // Para actualizar la clase 'activa' visualmente
}

function consumirComodin(tipo) {
  comodines[turno] = comodines[turno].filter(c => c !== tipo);
  mostrarComodines();
}

function mostrarComodinActivo() {
  if (!comodinActivo) {
    turnoTexto.textContent = "TURNO: " + turno; // Texto más limpio
    turnoTexto.classList.remove("turno-comodin");
    return;
  }
  
  let nombre = "";
  switch (comodinActivo) {
    case "doble": nombre = "TURNO DOBLE"; break;
    case "reemplazo": nombre = "REEMPLAZO"; break;
    case "bloqueo": nombre = "BLOQUEO"; break;
    case "mover": nombre = (origenMover === null) ? "MOVER: ELIGE ORIGEN" : "MOVER: DESTINO"; break;
  }

  turnoTexto.textContent = nombre; // Solo mostramos la acción para no saturar
  turnoTexto.classList.add("turno-comodin");
}

function salir() { alert("Cierra la pestaña para salir"); }
function unirse() { alert("Modo disponible en fase 3"); }

function volverMenu() {
    // Limpiar el overlay por si acaso estaba abierto
    const overlay = document.getElementById("victoria-final-overlay");
    if (overlay) {
        overlay.classList.remove("visible");
        overlay.style.display = "none";
    }

    // Detener cualquier tiempo activo
    if (intervalo) clearInterval(intervalo);

    // Reset de variables
    tablero = Array(16).fill("");
    puntosX = 0;
    puntosO = 0;
    juegoTerminado = false;
    comodinActivo = null;
    esPrimeraCarga = true;

    // Cambiar pantallas
    document.getElementById("juego").style.display = "none";
    document.getElementById("menu").style.display = "block";
    
    actualizarMarcador();
}

function manejarVictoria(linea) {
  mostrarVictoria(linea); 
  juegoTerminado = true;

  if (turno === "X") puntosX++;
  else puntosO++;

  actualizarMarcador();

  setTimeout(() => {
    // CONDICIÓN DE VICTORIA FINAL (A 2 PUNTOS)
    if (puntosX === 2 || puntosO === 2) {
      manejarVictoriaPartido();
    } else {
      // VICTORIA DE RONDA NORMAL
      alert("Ronda ganada por " + turno);
      nuevaRonda();
    }
  }, 700);
}

function manejarVictoriaPartido() {
    const overlay = document.getElementById("victoria-final-overlay");
    const textoGana = document.getElementById("texto-ganador");
    
    if (overlay && textoGana) {
        // 1. Cambiamos el texto al ganador real
        textoGana.textContent = `¡JUGADOR ${turno} GANA EL PARTIDO!`;
        
        // 2. Hacemos visible el overlay
        overlay.style.display = "flex"; 
        
        // 3. Pequeño delay para que la transición de CSS (opacity) funcione
        setTimeout(() => {
            overlay.classList.add("visible");
        }, 10);
    }

    // Opcional: Pausar la música de fondo si tienes
    if(typeof sonidos !== 'undefined' && sonidos.musica) {
        sonidos.musica.pause();
    }
}