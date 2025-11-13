const URL = "https://teachablemachine.withgoogle.com/models/L3KUN-G4d/";
let model, webcam, maxPredictions;
let isRunning = false;

const character = document.getElementById("character");
const mouthText = document.querySelector(".mouth-text");
const messageBubble = document.getElementById("message");
const statusText = document.getElementById("status");
const startBtn = document.getElementById("startBtn");
const levelFill = document.getElementById("level-fill");
const levelText = document.getElementById("level-text");

const phrasesPerClass = {
    "Class 1": ["¡Hola, te vi moverte! 👋", "¡Detecté Clase 1! 🎯", "¡Movimiento Clase 1! ⭐"],
    "Class 2": ["¡Wow, Clase 2! 🎉", "¡Increíble movimiento! 🚀", "¡Eso estuvo genial! 💫"],
    "Class 3": ["¡Clase 3 detectada! ⚡", "¡Qué energía! 🌟", "¡Fantástico! 🎊"]
};

const colorsPerClass = {
    "Class 1": "blue",
    "Class 2": "green",
    "Class 3": "purple"
};

let lastReactionTime = 0;
let lastDetectedClass = null;

startBtn.addEventListener("click", () => {
    if (!isRunning) {
        init();
    } else {
        stop();
    }
});

async function init() {
    try {
        statusText.textContent = "Cargando modelo...";

        const modelURL = URL + "model.json";
        const metadataURL = URL + "metadata.json";

        model = await tmPose.load(modelURL, metadataURL);
        maxPredictions = model.getTotalClasses();

        const size = 320;
        const flip = true;
        webcam = new tmPose.Webcam(size, size, flip);
        await webcam.setup();
        await webcam.play();

        isRunning = true;
        startBtn.textContent = "⏹️ Detener";
        statusText.textContent = "¡Listo! Muévete frente a la cámara";

        document.getElementById("webcam-container").appendChild(webcam.canvas);

        loop();
    } catch (error) {
        statusText.textContent = "Error: " + error.message;
        console.error(error);
    }
}

function stop() {
    if (webcam) {
        webcam.stop();
        const canvas = document.querySelector("#webcam-container canvas");
        if (canvas) canvas.remove();
    }
    isRunning = false;
    startBtn.textContent = "🎥 Iniciar Cámara";
    statusText.textContent = "Cámara detenida";
    levelFill.style.width = "0%";
    levelText.textContent = "Nivel de confianza: 0%";
}

async function loop() {
    if (!isRunning) return;
    
    webcam.update();
    await predict();
    requestAnimationFrame(loop);
}

async function predict() {
    const { pose, posenetOutput } = await model.estimatePose(webcam.canvas);
    const predictions = await model.predict(posenetOutput);

    let highestPrediction = null;
    let highestProbability = 0;

    for (let i = 0; i < maxPredictions; i++) {
        if (predictions[i].probability > highestProbability) {
            highestProbability = predictions[i].probability;
            highestPrediction = predictions[i];
        }
    }

    const confidencePercent = Math.round(highestProbability * 100);
    levelFill.style.width = confidencePercent + "%";
    levelText.textContent = `Nivel de confianza: ${confidencePercent}%`;

    if (highestProbability > 0.6) {
        const className = highestPrediction.className;
        const now = Date.now();

        if (className !== lastDetectedClass || now - lastReactionTime > 2000) {
            reactToClass(className, confidencePercent, pose);
            lastReactionTime = now;
            lastDetectedClass = className;
        }

        statusText.textContent = `Detectado: ${className} (${confidencePercent}%)`;
        updateArms(pose);
    } else {
        statusText.textContent = "Esperando movimiento...";
        lastDetectedClass = null;
        resetArms();
    }
}

function updateArms(pose) {
    if (!pose || !pose.keypoints) {
        resetArms();
        return;
    }

    const leftShoulder = pose.keypoints[5];
    const rightShoulder = pose.keypoints[6];
    const leftWrist = pose.keypoints[9];
    const rightWrist = pose.keypoints[10];

    const leftArm = document.querySelector(".left-arm");
    const rightArm = document.querySelector(".right-arm");

    // Brazo izquierdo
    if (leftShoulder && leftWrist && leftShoulder.score > 0.3 && leftWrist.score > 0.3) {
        const leftDiff = leftShoulder.position.y - leftWrist.position.y;
        if (leftDiff > 50) {
            leftArm.classList.add("raised");
        } else {
            leftArm.classList.remove("raised");
        }
    } else {
        leftArm.classList.remove("raised");
    }

    // Brazo derecho
    if (rightShoulder && rightWrist && rightShoulder.score > 0.3 && rightWrist.score > 0.3) {
        const rightDiff = rightShoulder.position.y - rightWrist.position.y;
        if (rightDiff > 50) {
            rightArm.classList.add("raised");
        } else {
            rightArm.classList.remove("raised");
        }
    } else {
        rightArm.classList.remove("raised");
    }
}

function resetArms() {
    const leftArm = document.querySelector(".left-arm");
    const rightArm = document.querySelector(".right-arm");
    leftArm.classList.remove("raised");
    rightArm.classList.remove("raised");
}

function reactToClass(className, confidence, pose) {
    changeColorByClass(className);
    showMessageByClass(className);
    animateCharacter(confidence);
    movePupils();
}

function changeColorByClass(className) {
    const colors = ["blue", "red", "green", "yellow", "purple"];
    colors.forEach(color => character.classList.remove(`color-${color}`));

    const color = colorsPerClass[className] || "blue";
    character.classList.add(`color-${color}`);
}

function showMessageByClass(className) {
    const phrases = phrasesPerClass[className] || phrasesPerClass["Class 1"];
    const randomPhrase = phrases[Math.floor(Math.random() * phrases.length)];

    messageBubble.textContent = randomPhrase;
    messageBubble.classList.add("show");
    mouthText.textContent = "😃";

    setTimeout(() => {
        messageBubble.classList.remove("show");
        mouthText.textContent = "👋";
    }, 2000);
}

function animateCharacter(confidence) {
    character.classList.remove("bounce", "shake");
    void character.offsetWidth;

    if (confidence > 80) {
        character.classList.add("bounce");
    } else if (confidence > 65) {
        character.classList.add("shake");
    }

    setTimeout(() => {
        character.classList.remove("bounce", "shake");
    }, 500);
}

function movePupils() {
    const leftPupil = document.querySelector(".left-pupil");
    const rightPupil = document.querySelector(".right-pupil");

    const randomX = Math.random() * 4 - 2;
    const randomY = Math.random() * 4 - 2;

    leftPupil.setAttribute("cx", 85 + randomX);
    leftPupil.setAttribute("cy", 67 + randomY);
    rightPupil.setAttribute("cx", 115 + randomX);
    rightPupil.setAttribute("cy", 67 + randomY);

    setTimeout(() => {
        leftPupil.setAttribute("cx", "85");
        leftPupil.setAttribute("cy", "67");
        rightPupil.setAttribute("cx", "115");
        rightPupil.setAttribute("cy", "67");
    }, 500);
}
