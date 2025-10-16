
// file: index.mjs


const { floor, round, hypot, atan2 } = Math

const PI = Math.PI
const PIx2 = PI * 2
const PI12 = PI * .5
const PI32 = PI * 1.5

function mod(n, m) {
  return ((n % m) + m) % m
}

// factor зависит от размера тайлов в пикселях
// и их соотношения с объектами мира
// данный коэфициент подобран в ручную
// для того, чтобы 3 тайла была равны 1 метру
function metersToTiles(meters) {
  return meters * 3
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
    this.speedMax = options.speedMax ?? this.speed
    this.viewAngle = options.viewAngle ?? 0
    this.player = options.player ?? false
    this.health = options.health ?? 0
    this.alive = options.alive ?? false
    this.title = options.title ?? null
    this.sprite = options.sprite ?? null
  }

  update(deltaTime, engine) {

    if (this.player) {

      const { camera, controls, gc } = engine
      const { width, height } = gc.canvas
      const hWidth = width * .5
      const hHeight = height * .5
      
      let speed = deltaTime
      speed *= controls.keys.get('ShiftLeft')
        ? this.speedMax
        : this.speed

      let x = 0
      let y = 0

      if (controls.keys.get('KeyD')) x += 1
      if (controls.keys.get('KeyA')) x -= 1
      if (controls.keys.get('KeyS')) y += 1
      if (controls.keys.get('KeyW')) y -= 1

      const length = hypot(x, y)
      
      if (length !== 0) {
        x /= length
        y /= length
        this.x += x * speed
        this.y += y * speed
        if (controls.keys.get('ShiftLeft')) {
          this.viewAngle = atan2(y, x)
        }
      }

      if (
        !controls.keys.get('ShiftLeft')
        && controls.pointer.x !== null
        && controls.pointer.y !== null
      ) {
        this.viewAngle = atan2(
          controls.pointer.y - hHeight,
          controls.pointer.x - hWidth
        )
      }
     

    }

  }

  render({ canvas, context }, camera, controls) {
 
    const { width, height } = canvas
    const hWidth = width * .5
    const hHeight = height * .5
    const xOffset = (this.x - camera.x) * camera.scale
    const yOffset = (this.y - camera.y) * camera.scale
    const x = hWidth + xOffset
    const y = hHeight + yOffset
 
    const { buttons, pointer, keys } = controls
    if (
      controls.buttons.get(2)
      && !keys.get('ShiftLeft')
      && pointer.x !== null
      && pointer.y !== null
    ) {
      context.strokeStyle = 'White'
      context.beginPath()
      context.moveTo(hWidth, hHeight)
      context.lineTo(pointer.x, pointer.y)
      context.stroke()
    }
    
    if (this.sprite) {
      context.save()
      context.translate(x, y)
      context.rotate(this.viewAngle)
      context.drawImage(
        this.sprite,
        -this.sprite.width * .5,
        -this.sprite.height * .5,
        this.sprite.width,
        this.sprite.height
      )
      context.restore()
    } else {
      // if entity is circle
      const size = camera.scale * (this.size * .5)
      context.beginPath()
      context.arc(x, y, size, 0, PIx2)
      context.fillStyle = this.color
      context.fill()
    }

  }

}

// fire, light, smoke, mist, leafs, etc
class Particle extends GameObject {}


// game engine objects

class Controls {

  constructor({ canvas }) {
    this.keys = new Map()
    this.buttons = new Map()
    this.pointer = { x: null, y: null }

    window.addEventListener('contextmenu',  this.contextMenu.bind(this))
    window.addEventListener('keydown',      this.updateKeys.bind(this))
    window.addEventListener('keyup',        this.updateKeys.bind(this))
    canvas.addEventListener('pointermove',  this.pointerMove.bind(this))
    canvas.addEventListener('pointerleave', this.pointerLeave.bind(this))
    canvas.addEventListener('pointerdown',  this.updateButtons.bind(this))
    canvas.addEventListener('pointerup',    this.updateButtons.bind(this))
  }

  updateKeys({ type, code }) {
    if (['keydown', 'keyup'].includes(type)) {
      this.keys.set(code, type === 'keydown')
    }
  }
  
  updateButtons({ type, button }) {
    if (['pointerdown', 'pointerup'].includes(type)) {
      this.buttons.set(button, type === 'pointerdown')
    }
  }
  
  contextMenu(event) {
    event.preventDefault()
  }
  
  pointerMove(event) {
    const { clientX, clientY, target } = event
    const domRect = target.getBoundingClientRect()
    this.pointer.x = clientX - domRect.left
    this.pointer.y = clientY - domRect.top
  }
  
  pointerLeave(event) {
    this.pointer.x = null
    this.pointer.y = null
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
      controls,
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
        entity.render(gc, this, controls)
      }
    }

  }

  drawGrid({ canvas, context }) {

    const { width, height } = canvas
    const hWidth = width * .5
    const hHeight = height * .5

    // переносим координаты мира на плоскость экрана
    // и рисуем координатную сетку
    // с ячейкой равной this.scale в пикселях

    const xOffset = mod(this.x * this.scale, this.scale)
    const yOffset = mod(this.y * this.scale, this.scale)

    const xMin = mod(hWidth - xOffset, this.scale)
    const yMin = mod(hHeight - yOffset, this.scale)

    context.save()
    context.translate(.5, .5)
    context.beginPath()
    for (let x = xMin; x < width; x += this.scale) {
      context.moveTo(x, 0)
      context.lineTo(x, height)
    }
    for (let y = yMin; y < height; y += this.scale) {
      context.moveTo(0, y)
      context.lineTo(width, y)
    }
    context.strokeStyle = '#001c39'
    context.stroke()
    context.restore()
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
    //this.context = this.canvas.getContext('2d', { alpha: false })
    this.context = this.canvas.getContext('2d', { alpha: true })

    this.canvas.width = width
    this.canvas.height = height
    this.canvas.style.backgroundColor = 'Black'
    //this.canvas.style.imageRendering = 'pixelated'
    //this.context.imageSmoothingEnabled = false
    //this.context.translate(.5, .5)
  }

  clear() {
    this.context.clearRect(
      0, 0, this.canvas.width, this.canvas.height)
  }

}

class VectorImage {
  
  static createSoldierSprite(engine, scale = 1) {
 
    const size = engine.camera.scale * 1.5 * scale
    const factor = .6875
    const gc = new GC(size * factor, size)

    const { canvas, context } = gc
    const { width, height } = canvas
    const hWidth = width * .5
    const hHeight = height * .5

    const characterX = hWidth + hWidth * .12
    const characterY = hHeight

    const characterH = height - height / 16
    const characterW = characterH / 3
    const hCharacterW = characterW * .5
    const hCharacterH = characterH * .5

    const bodyX = characterX - hCharacterW // shoulders x starts
    const bodyY = characterY - hCharacterH // shoulders y starts
    const bodyW = characterW - 1 // shoulders width
    const bodyH = characterH - 1 // shoulders height

    context.strokeStyle = 'White'
    context.fillStyle = 'Black'
    
    context.fillRect(bodyX, bodyY, bodyW, bodyH)
    context.strokeRect(bodyX, bodyY, bodyW, bodyH)

    const handsW = bodyW * .2
    const handsH = handsW * 3
    const lHandX = bodyX + bodyW
    const lHandY = bodyY
    const rHandX = lHandX
    const rHandY = bodyY + bodyH - handsH

    context.fillRect(lHandX, lHandY, handsW, handsH)
    context.fillRect(rHandX, rHandY, handsW, handsH)
    context.strokeRect(lHandX, lHandY, handsW, handsH)
    context.strokeRect(rHandX, rHandY, handsW, handsH)

    const backpackW = bodyW * .6
    const backpackH = bodyH * .6
    const backpackX = bodyX - backpackW
    const backpackY = characterY - backpackH * .5

    context.fillRect(backpackX, backpackY, backpackW, backpackH)
    context.strokeRect(backpackX, backpackY, backpackW, backpackH)

    const headR = hCharacterH * .5
    const headX = characterX + headR * .1
    const headY = characterY

    context.beginPath()
    context.arc(headX, headY, headR, 0, PIx2)
    context.fill()
    context.stroke()
    
    return gc.canvas
  }
  
  static drawSprite(sprite, parent) {
    parent.appendChild(sprite)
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
    this.controls = new Controls(this.gc)
    this.entities = []
    this.camera = camera
    this.loop = loop
    this.rootSelector = rootSelector
    this.showFPS = showFPS
    this.update = () => {}
    this.render = () => {}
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
      controls: this.controls,
      gc: this.gc,
      entities: this.entities,
    })
    
    this.render(this.gc)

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

// game logic

const engine = new UberEngine({
  width: 320 * 3,
  height: 180 * 3,
  rootSelector: 'body',
  loop: true,
  showFPS: true,
  camera: new Camera({
    target: null,
    x: 0, y: 0,
    scale: 32, // pixels in tile
    speed: 1,  // tiles per second
  }),
})

const entity = engine.addEntity({
  x: 0, y: 0,
  color: 'DeepPink',
                    // 50 cm is the width of a human's shoulders
  size: metersToTiles(.50, engine.camera.scale), 
  speed: 3, // tiles per second
  speedMax: 9,
  player: true,
  viewAngle: 0,
  sprite: VectorImage.createSoldierSprite(engine, 1)
})

engine.camera.target = entity

engine.update = function(deltaTime) {

  for (const entity of this.entities) {
    entity.update(deltaTime, this)
  }

}

engine.render = function({ canvas, context }) {
  
  const { pointer } = this.controls
  
  if (pointer.x === null || pointer.y === null) return
  context.strokeStyle = 'White'
  context.beginPath()
  context.arc(pointer.x, pointer.y, 8, 0, PIx2)
  context.stroke()
  
  //const { buttons } = this.controls
  //const player = this.camera.target
  
  //if (buttons.get(0) || buttons.get(2)) {
  //  
  //  const { width, height } = canvas
  //  const hWidth = width * .5
  //  const hHeight = height * .5
  //  
  //  context.strokeStyle = 'White'
  //  context.beginPath()
  //  context.moveTo(hWidth, hHeight)
  //  context.lineTo(pointer.x, pointer.y)
  //  context.stroke()
  //}
  
}

engine.run()

document.addEventListener('DOMContentLoaded', () => {
  VectorImage.drawSprite(entity.sprite, document.body)
})
