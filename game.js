
const canvas = document.getElementById("gameCanvas");
const engine = new BABYLON.Engine(canvas, true);

let scene;
let ball;
let goalkeeper;
let kicker;
let kickingLeg;
let shooting = false;

let goals = 0;
let saves = 0;
let attempt = 1;
let gameOver = false;

const lanes = {
  left: -2.5,
  center: 0,
  right: 2.5
};

function material(name, color) {
  const mat = new BABYLON.StandardMaterial(name, scene);
  mat.diffuseColor = color;
  return mat;
}

function createGame() {
  scene = new BABYLON.Scene(engine);
  scene.clearColor = new BABYLON.Color4(0.45, 0.68, 0.85, 1);

  const camera = new BABYLON.ArcRotateCamera(
    "camera",
    -Math.PI / 2,
    1.15,
    19,
    new BABYLON.Vector3(0, 1.3, 5),
    scene
  );

  camera.attachControl(canvas, true);
  camera.lowerRadiusLimit = 15;
  camera.upperRadiusLimit = 22;
  camera.lowerBetaLimit = 0.9;
  camera.upperBetaLimit = 1.35;

  const light = new BABYLON.HemisphericLight(
    "light",
    new BABYLON.Vector3(0, 1, 0),
    scene
  );
  light.intensity = 1;

  const grass = material(
    "grass",
    new BABYLON.Color3(0.08, 0.34, 0.14)
  );

  const white = material(
    "white",
    new BABYLON.Color3(1, 1, 1)
  );

  const dark = material(
    "keeperKit",
    new BABYLON.Color3(0.035, 0.045, 0.04)
  );

  const skin = material(
    "skin",
    new BABYLON.Color3(0.65, 0.38, 0.23)
  );

  const pitch = BABYLON.MeshBuilder.CreateGround(
    "pitch",
    { width: 24, height: 32 },
    scene
  );
  pitch.material = grass;

  function line(name, points) {
    const mesh = BABYLON.MeshBuilder.CreateLines(name, {
      points: points.map(p =>
        new BABYLON.Vector3(p[0], 0.04, p[1])
      )
    }, scene);

    mesh.color = BABYLON.Color3.White();
  }

  line("goalLine", [[-11,12],[11,12]]);
  line("boxLeft", [[-6,12],[-6,5]]);
  line("boxRight", [[6,12],[6,5]]);
  line("boxFront", [[-6,5],[6,5]]);

  // Goal posts
  function goalPost(name, x, y, z, w, h, d) {
    const post = BABYLON.MeshBuilder.CreateBox(name, {
      width: w,
      height: h,
      depth: d
    }, scene);

    post.position.set(x,y,z);
    post.material = white;
    return post;
  }

  goalPost("leftPost",-3.66,1.25,12,0.18,2.5,0.18);
  goalPost("rightPost",3.66,1.25,12,0.18,2.5,0.18);
  goalPost("crossbar",0,2.5,12,7.5,0.18,0.18);

  // Goal net
  for (let x = -3.5; x <= 3.5; x += 0.7) {
    BABYLON.MeshBuilder.CreateLines("net", {
      points: [
        new BABYLON.Vector3(x,0.1,12.1),
        new BABYLON.Vector3(x,2.4,12.1)
      ]
    }, scene).color = BABYLON.Color3.White();
  }

  // Goalkeeper group
  goalkeeper = new BABYLON.TransformNode("goalkeeper", scene);

  const body = BABYLON.MeshBuilder.CreateCapsule(
    "keeperBody",
    { height: 1.65, radius: 0.38 },
    scene
  );
  body.parent = goalkeeper;
  body.position.y = 0.95;
  body.material = dark;

  const head = BABYLON.MeshBuilder.CreateSphere(
    "keeperHead",
    { diameter: 0.5 },
    scene
  );
  head.parent = goalkeeper;
  head.position.y = 1.95;
  head.material = skin;

  // Arms
  const armLeft = BABYLON.MeshBuilder.CreateCapsule(
    "leftArm",
    { height: 0.95, radius: 0.13 },
    scene
  );
  armLeft.parent = goalkeeper;
  armLeft.position.set(-0.48,1.1,0);
  armLeft.rotation.z = -0.5;
  armLeft.material = dark;

  const armRight = armLeft.clone("rightArm");
  armRight.parent = goalkeeper;
  armRight.position.x = 0.48;
  armRight.rotation.z = 0.5;

  goalkeeper.position.set(0,0,10.8);

  // Football
  ball = BABYLON.MeshBuilder.CreateSphere(
    "football",
    { diameter: 0.45, segments: 24 },
    scene
  );

  ball.position.set(0,0.23,0);
  ball.material = white;

  const patch = BABYLON.MeshBuilder.CreateSphere(
    "ballPatch",
    { diameter: 0.15 },
    scene
  );
  patch.parent = ball;
  patch.position.set(0.12,0.08,-0.15);
  patch.material = dark;

  return scene;
}

function updateScoreboard() {
  document.getElementById("goals").textContent = goals;
  document.getElementById("saves").textContent = saves;
  document.getElementById("attempt").textContent =
    gameOver ? "FINISHED" : attempt + " / 5";
}

function shoot(direction) {
  if (shooting || gameOver) return;

  shooting = true;

  document.getElementById("message").textContent =
    "The goalkeeper is preparing...";

  const shotX = lanes[direction];

  // Goalkeeper chooses a direction
  const keeperDirection = ["left","center","right"][
    Math.floor(Math.random() * 3)
  ];

  const keeperX = lanes[keeperDirection];

  const saved = direction === keeperDirection;

  const start = performance.now();
  const duration = 1150;

  const startBall = ball.position.clone();
  const startKeeper = goalkeeper.position.clone();

  const startRotation = goalkeeper.rotation.z;
  const diveRotation =
    keeperDirection === "left" ? -1.05 :
    keeperDirection === "right" ? 1.05 : 0;

  const keeperEndX = keeperX * 0.85;

  document.getElementById("message").textContent =
    "SHOT! Can the goalkeeper save it?";

  function animate() {
    const progress = Math.min(
      (performance.now() - start) / duration,
      1
    );

    const eased = 1 - Math.pow(1-progress,3);

    ball.position.x = startBall.x +
      (shotX-startBall.x)*eased;

    ball.position.z = startBall.z +
      (11.7-startBall.z)*eased;

    ball.position.y = 0.23 +
      progress * 1.1 +
      Math.sin(progress*Math.PI)*1.2;

    ball.rotation.x += 0.18;
    ball.rotation.z += 0.12;

    goalkeeper.position.x =
      startKeeper.x + (keeperEndX-startKeeper.x)*eased;

    goalkeeper.position.y =
      Math.sin(progress*Math.PI)*0.45;

    goalkeeper.rotation.z =
      startRotation + (diveRotation-startRotation)*eased;

    if (progress < 1) {
      requestAnimationFrame(animate);
    } else {
      finishShot(saved);
    }
  }

  requestAnimationFrame(animate);
}


function updateScoreboard() {
  const completedShots = goals + saves;

  document.getElementById("goals").textContent = goals;
  document.getElementById("saves").textContent = saves;

  document.getElementById("attempt").textContent =
    gameOver ? "FINISHED" : `${completedShots + 1} / 5`;
}

function finishShot(saved) {
  shooting = false;

  if (saved) {
    saves++;

    document.getElementById("message").textContent =
      "SAVED! Incredible goalkeeping!";
  } else {
    goals++;

    document.getElementById("message").textContent =
      "GOOOAL! Brilliant finish!";
  }

  const completedShots = goals + saves;

  if (completedShots >= 5) {
    gameOver = true;
    updateScoreboard();

    document.getElementById("message").textContent =
      "FULL TIME! You scored " + goals +
      " goals and the goalkeeper made " + saves +
      " saves from 5 penalties.";

    return;
  }

  updateScoreboard();

  setTimeout(() => {
    ball.position.set(0, 0.23, 0);
    ball.rotation.set(0, 0, 0);

    goalkeeper.position.set(0, 0, 10.8);
    goalkeeper.rotation.set(0, 0, 0);

    document.getElementById("message").textContent =
      "Next penalty! Choose your direction.";
  }, 900);
}

function resetGame() {
  goals = 0;
  saves = 0;
  attempt = 1;
  gameOver = false;
  shooting = false;

  ball.position.set(0, 0.23, 0);
  ball.rotation.set(0, 0, 0);

  goalkeeper.position.set(0, 0, 10.8);
  goalkeeper.rotation.set(0, 0, 0);

  updateScoreboard();

  document.getElementById("message").textContent =
    "New match! Take your first penalty.";
}

createGame();

document.getElementById("loading").style.display = "none";

updateScoreboard();

engine.runRenderLoop(() => {
  scene.render();
});

window.addEventListener("resize", () => {
  engine.resize();
});
