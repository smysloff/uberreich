
// file: index.mjs


const { floor, round, hypot } = Math
const PI = Math.PI
const PIx2 = PI * 2

function mod(n, m) {
  return ((n % m) + m) % m
}

// factor зависит от размера тайлов в пикселях
// и их соотношения с объектами мира
// данный коэфициент подобран в ручную
function metersToTiles(meters, scale) {
  return meters * scale * .25
}


// base abstract game object
class GameObject {
  constructor(options = {}) {}
}

// walkable lower tiles: grass, dirt, etc.
class FloorTile extends GameObject {}

// impassable middle tiles: stone, wood, etc,
class WallTile extends GameObject {}

// walkable upper tiles
class CeilTile extends GameObject {}

// soldiers, trees, rocks, guns, bullets, etc
class Entity extends GameObject {

  constructor(options = {}) {
    super(options)
    this.x = options.x ?? 0
    this.y = options.y ?? 0
    this.size = options.size ?? 0
    this.color = options.color ?? 'White'
    this.speed = options.speed ?? 0
    this.angle = options.angle ?? 0
    this.player = options.player ?? false
    this.health = options.health ?? 0
    this.alive = options.alive ?? false
    this.title = options.title ?? null
  }

  update(deltaTime, engine) {

    if (this.player) {

      const { camera, controls } = engine
      const speed = this.speed * camera.scale * deltaTime

      let x = 0
      let y = 0

      if (controls.keys.get('KeyD')) x += 1
      if (controls.keys.get('KeyA')) x -= 1
      if (controls.keys.get('KeyS')) y += 1
      if (controls.keys.get('KeyW')) y -= 1

      const length = hypot(x, y)
      if (length === 0) return

      x /= length
      y /= length

      this.x += x * speed
      this.y += y * speed

      // Обновляем угол направления, если нужно
      // this.angle = Math.atan2(y, x)
    }

  }

  render({ canvas, context }, camera) {
    const { width, height } = canvas
    const hWidth = floor(width * .5)
    const hHeight = floor(height * .5)
    const xOffset = (this.x - camera.x) * camera.scale
    const yOffset = (this.y - camera.y) * camera.scale
    const x = hWidth + xOffset
    const y = hHeight + yOffset
    const size = camera.scale * (this.size * .5)
    context.beginPath()
    context.arc(x, y, size, 0, PIx2)
    context.fillStyle = this.color
    context.fill()
  }

}

// fire, light, smoke, mist, leafs, etc
class Particle extends GameObject {}


// game engine objects

class Controls {

  constructor() {
    this.keys = new Map()
    this.buttons = new Map()

    window.addEventListener('keydown', this.updateKeys.bind(this))
    window.addEventListener('keyup',   this.updateKeys.bind(this))
  }

  updateKeys({ type, code }) {
    if (['keydown', 'keyup'].includes(type)) {
      this.keys.set(code, type === 'keydown')
    }
  }

}

class Camera {

  constructor(
    {
      target = null,
      x = 0, y = 0, // position
      scale = 32,   // pixels in tile
      speed = 1,    // tiles per second
      lerp = false, // smoth camera movement to target
    } = {}
  ) {
    this.target = target
    this.x = x
    this.y = y
    this.scale = scale
    this.speed = speed
    this.lerp = lerp
  }

  update(deltaTime) {

    if (this.target) {

      // плавное следование камеры за целью
      if (this.lerp) {
        const lerpFactor = .1
        this.x += (this.target.x - this.x) * lerpFactor
        this.y += (this.target.y - this.y) * lerpFactor
      //  неплавное следование камеры за целью
      } else {
        this.x = this.target.x
        this.y = this.target.y
      }

    } else {
      // @todo get logic from entity movement
    }

  }

  render(
    {
      gc,
      entities = [],
      // other GameObjects
    } = {}
  ) {

    // рисуем координатную сетку пространства
    this.drawGrid(gc)

    // рисуем сущности
    if (entities.length > 0) {
      for (const entity of entities) {
        entity.render(gc, this)
      }
    }

  }

  drawGrid({ canvas, context }) {

    const { width, height } = canvas
    const hWidth = floor(width * .5)
    const hHeight = floor(height * .5)

    // переносим координаты мира на плоскость экрана
    // и рисуем координатную сетку
    // с ячейкой равной this.scale в пикселях

    const xOffset = mod(this.x * this.scale, this.scale)
    const yOffset = mod(this.y * this.scale, this.scale)

    const xMin = round(mod(hWidth - xOffset, this.scale))
    const yMin = round(mod(hHeight - yOffset, this.scale))

    context.beginPath()
    for (let x = xMin; x < width; x += this.scale) {
      context.moveTo(x, 0)
      context.lineTo(x, height)
    }
    for (let y = yMin; y < height; y += this.scale) {
      context.moveTo(0, y)
      context.lineTo(width, y)
    }
    context.strokeStyle = 'DodgerBlue'
    context.stroke()
  }

}

class GameMap {}



class FPS {

  constructor() {
    this.reset()
  }

  reset(timestamp = 0) {
    this.value = 0
    this.count = 0
    this.lastTime = timestamp
    this.accTime = 0
  }

  update(timestamp = 0) {
    const deltaTime = timestamp - this.lastTime
    this.lastTime = timestamp
    this.accTime += deltaTime
    ++this.count
    if (this.accTime >= 1000) {
      this.value = this.count
      this.count = 0
      this.accTime -= 1000
    }
    return deltaTime * .001 // deltaTime in sec
  }

  render({ canvas, context }, fontSize = 14) {
    const { width } = canvas
    const halfFontSize = floor(fontSize * .5)
    context.fillStyle = 'LimeGreen'
    context.textAlign = 'right'
    context.textBaseline = 'top'
    context.font = `${ fontSize }px monospace`
    context.fillText(
      this.value, width - halfFontSize, halfFontSize)
  }

}

class GC {

  constructor(width = 320, height = 180) {

    if (isNaN(width) || width < 1) {
      throw new TypeError('GC width must be a positive number')
    }

    if (isNaN(height) || height < 1) {
      throw new TypeError('GC height must be a positive number')
    }

    this.canvas = document.createElement('canvas')
    this.context = this.canvas.getContext('2d', { alpha: false })

    this.canvas.width = width
    this.canvas.height = height
    this.canvas.style.backgroundColor = 'Black'
    //this.canvas.style.imageRendering = 'pixelated'
    this.context.translate(.5, .5)
    this.context.imageSmoothingEnabled = false
  }

  clear() {
    this.context.clearRect(
      0, 0, this.canvas.width, this.canvas.height)
  }

}


class UberEngine {

  constructor(
    {
      width = 320,
      height = 180,
      loop = false,
      rootSelector = 'body',
      showFPS = false,
      camera = new Camera(),
    } = {}
  ) {
    this.gc = new GC(width, height)
    this.fps = new FPS()
    this.controls = new Controls()
    this.entities = []
    this.camera = camera
    this.loop = loop
    this.rootSelector = rootSelector
    this.showFPS = showFPS
    this.update = () => {}
  }

  run() {

    this.root =
      window.document.querySelector(this.rootSelector)

    if (!this.root) {
      throw new Error(
        'Root element not found for selector: '
          + this.rootSelector)
    }

    this.root.appendChild(this.gc.canvas)

    this.fps.reset()

    this.frame()

  }

  frame(timestamp = 0) {

    if (this.loop) {
      window.requestAnimationFrame(
        (timestamp) => this.frame(timestamp)
      )
    }

    const deltaTime = this.fps.update(timestamp)
    this.update(deltaTime)
    this.camera.update(deltaTime)

    this.gc.clear()

    this.camera.render({
      gc: this.gc,
      entities: this.entities,
    })

    if (this.showFPS) {
      this.fps.render(this.gc)
    }

  }

  addEntity(options = {}) {
    const entity = new Entity(options)
    this.entities.push(entity)
    return entity
  }

}


const engine = new UberEngine({
  width: 320 * 1,
  height: 180 * 1,
  rootSelector: 'body',
  loop: true,
  showFPS: true,
  camera: new Camera({
    target: null,
    x: 0, y: 0,
    scale: 12, // pixels in tile
    speed: 1,  // tiles per second
  }),
})

const entity = engine.addEntity({
  x: 0, y: 0,
  color: 'DeepPink',
                    // 50 см ширина человека в плечах
  size: metersToTiles(.50, engine.camera.scale), 
  speed: 1, // tiles per second
  player: true,
})

engine.camera.target = entity

engine.update = function(deltaTime) {

  for (const entity of this.entities) {
    entity.update(deltaTime, this)
  }

  // for testing purpose add camera update
  //const { camera } = this
  //const cameraSpeed = camera.speed * deltaTime
  //camera.x += cameraSpeed
  //camera.y += cameraSpeed

  // for testing purpose add entity
  //const entitySpeed = entity.speed * deltaTime
  //entity.x += entitySpeed
  //entity.y += entitySpeed

}

engine.run()
