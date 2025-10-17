
// entities/Entity.mjs

import GameObject from '../GameObject.mjs'

const { atan2, hypot } = Math


// walkable lower tiles: grass, dirt, etc.
export class FloorTile extends GameObject {}

// impassable middle tiles: stone, wood, etc,
export class WallTile extends GameObject {}

// walkable upper tiles
export class CeilTile extends GameObject {}

// soldiers, trees, rocks, guns, bullets, etc
export class Entity extends GameObject {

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
      speed *= controls.keys.get('Space')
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
        if (controls.keys.get('Space')) {
          this.viewAngle = atan2(y, x)
        }
      }

      if (
        !controls.keys.get('Space')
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
      && !keys.get('Space')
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
export class Particle extends GameObject {}

