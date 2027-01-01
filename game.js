
const canvas = document.getElementById("gameCanvas");
const engine = new BABYLON.Engine(canvas, true);

let scene;
let ball;
let goalkeeper;
let shooting = false;
let shotStart = 0;
let shotDuration = 1100;
let startPosition;
let targetPosition;
let keeperStart;
let keeperTarget;
let shotDirection = "";

function createMaterial(name, color) {
  const material = new BABYLON.StandardMaterial(name, scene);
  material.diffuseColor = color;
  return material;
}

function createGame() {
  scene = new BABYLON.Scene(engine);
  scene.clearColor = new BABYLON.Color4(0.45, 0.68, 0.85, 1);

  const camera = new BABYLON.ArcRotateCamera(
    "camera",
    -Math.PI / 2,
    1.18,
    19,
    new BABYLON.Vector3(0, 1.5, 5),
    scene
  );

  camera.attachControl(canvas, true);
  camera.lowerRadiusLimit = 15;
  camera.upperRadiusLimit = 24;
  camera.lowerBetaLimit = 0.9;
  camera.upperBetaLimit = 1.35;

  const light = new BABYLON.HemisphericLight(
    "light",
    new BABYLON.Vector3(0, 1, 0),
    scene
  );
  light.intensity = 0.95;

  const grass = createMaterial(
    "grass",
    new BABYLON.Color3(0.10, 0.38, 0.16)
  );

  const white = createMaterial(
    "white",
    new BABYLON.Color3(1, 1, 1)
  );

  const dark = createMaterial(
    "dark",
    new BABYLON.Color3(0.08, 0.12, 0.10)
  );

  const goalMaterial = createMaterial(
    "goal",
    new BABYLON.Color3(0.85, 0.90, 0.88)
  );

  const pitch = BABYLON.MeshBuilder.CreateGround(
    "pitch",
    { width: 24, height: 32 },
    scene
  );
  pitch.material = grass;

  // Pitch markings
  function line(name, x1, z1, x2, z2) {
    const mesh = BABYLON.MeshBuilder.CreateLines(name, {
      points: [
        new BABYLON.Vector3(x1, 0.03, z1),
        new BABYLON.Vector3(x2, 0.03, z2)
      ]
    }, scene);
    mesh.color = BABYLON.Color3.White();
  }

  line("goalLine", -11, 12, 11, 12);
  line("leftBox", -6, 12, -6, 5);
  line("rightBox", 6, 12, 6, 5);
  line("boxFront", -6, 5, 6, 5);

  // Goal posts and crossbar
  const postLeft = BABYLON.MeshBuilder.CreateBox(
    "leftPost",
    { width: 0.18, height: 2.5, depth: 0.18 },
    scene
  );
  postLeft.position.set(-3.66, 1.25, 12);

  const postRight = postLeft.clone("rightPost");
  postRight.position.x = 3.66;

  const crossbar = BABYLON.MeshBuilder.CreateBox(
    "crossbar",
    { width: 7.5, height: 0.18, depth: 0.18 },
    scene
  );
  crossbar.position.set(0, 2.5, 12);

  postLeft.material = goalMaterial;
  postRight.material = goalMaterial;
  crossbar.material = goalMaterial;

  // Net
  for (let x = -3.5; x <= 3.5; x += 0.7) {
    const netLine = BABYLON.MeshBuilder.CreateLines("net", {
      points: [
        new BABYLON.Vector3(x, 0.1, 12.1),
        new BABYLON.Vector3(x, 2.4, 12.1)
      ]
    }, scene);
    netLine.color = BABYLON.Color3.White();
  }

  // Goalkeeper body
  goalkeeper = BABYLON.MeshBuilder.CreateCapsule(
    "goalkeeper",
    { height: 1.8, radius: 0.42 },
    scene
  );
  goalkeeper.position.set(0, 1, 10.8);
  goalkeeper.material = dark;

  // Goalkeeper head
  const head = BABYLON.MeshBuilder.CreateSphere(
    "keeperHead",
    { diameter: 0.55 },
    scene
  );
  head.position.set(0, 2.05, 10.8);
  head.material = createMaterial(
    "keeperSkin",
    new BABYLON.Color3(0.75, 0.48, 0.30)
  );

  goalkeeper.metadata = { head: head };

  // Football
  ball = BABYLON.MeshBuilder.CreateSphere(
    "football",
    { diameter: 0.45, segments: 24 },
    scene
  );

  ball.position.set(0, 0.23, 0);
  ball.material = createMaterial(
    "ballMaterial",
    new BABYLON.Color3(1, 1, 1)
  );

  // Ball markings
  const patch = BABYLON.MeshBuilder.CreateSphere(
    "ballPatch",
    { diameter: 0.16 },
    scene
  );
  patch.parent = ball;
  patch.position.set(0.12, 0.08, -0.15);
  patch.material = dark;

  return scene;
}

function shoot(direction) {
  if (shooting) return;

  shooting = true;
  shotDirection = direction;
  shotStart = performance.now();

  startPosition = ball.position.clone();

  const x = direction === "left" ? -2.7 :
            direction === "right" ? 2.7 : 0;

  targetPosition = new BABYLON.Vector3(x, 1.25, 11.7);

  keeperStart = goalkeeper.position.clone();

  const keeperX = [-2.7, 0, 2.7][
    Math.floor(Math.random() * 3)
  ];

  keeperTarget = new BABYLON.Vector3(
    keeperX,
    1,
    10.8
  );

  document.getElementById("message").textContent =
    "The shot is away!";

  animateShot();
}

function animateShot() {
  const elapsed = performance.now() - shotStart;
  const progress = Math.min(elapsed / shotDuration, 1);

  const eased = 1 - Math.pow(1 - progress, 2);

  ball.position.x =
    startPosition.x +
    (targetPosition.x - startPosition.x) * eased;

  ball.position.z =
    startPosition.z +
    (targetPosition.z - startPosition.z) * eased;

  ball.position.y =
  0.23 +
  (1.25 - 0.23) * progress +
  Math.sin(progress * Math.PI) * 1.4;

  ball.rotation.x += 0.15;
  ball.rotation.z += 0.08;

  goalkeeper.position.x =
    keeperStart.x +
    (keeperTarget.x - keeperStart.x) * eased;

  goalkeeper.metadata.head.position.x =
    goalkeeper.position.x;

  if (progress < 1) {
    requestAnimationFrame(animateShot);
  } else {
    finishShot();
  }
}

function finishShot() {
  const saved = Math.abs(
    targetPosition.x - keeperTarget.x
  ) < 1.1;

  if (saved) {
    document.getElementById("message").textContent =
      "SAVED! The goalkeeper stopped your shot.";
  } else {
    document.getElementById("message").textContent =
      "GOOOAL! What a finish!";
  }
}

function resetGame() {
  if (!ball || !goalkeeper) return;

  shooting = false;

  ball.position.set(0, 0.23, 0);
  ball.rotation.set(0, 0, 0);

  goalkeeper.position.set(0, 1, 10.8);
  goalkeeper.metadata.head.position.set(0, 2.05, 10.8);

  document.getElementById("message").textContent =
    "Ready? Choose a direction to shoot.";
}

createGame();

engine.runRenderLoop(function () {
  scene.render();
});

window.addEventListener("resize", function () {
  engine.resize();
});

document.getElementById("loading").style.display = "none";
