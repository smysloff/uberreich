
// file: server.mjs

import http from 'node:http'
import { extname, resolve, join, dirname } from 'node:path'
import { open } from 'node:fs/promises'
import { argv, exit } from 'node:process'

const port = 6969
const host = '0.0.0.0'

function getEntryPoint() {
  return resolve(argv[1])
}

function getExtensionFromFilename(filename) {
  const type = typeof filename
  if (type !== 'string') {
    throw new TypeError(
      `'filename' must be of 'string' type, but `
        + `'${ type }' was passed`
    )
  }
  return extname(filename).slice(1)
}

function getDirectoryFromExtension(extension) {
  const type = typeof extension
  if (type !== 'string') {
    throw new TypeError(
      `'extension' must be of 'string' type, but `
        + `'${ type }' was passed`
    )
  }
  const rootDirectory = dirname(getEntryPoint())
  switch (extension) {
    case 'html': return join(rootDirectory, 'views')
    default:     return join(rootDirectory, 'public')
  }
}

function getDirectoryFromFilename(filename) {
  const type = typeof filename
  if (type !== 'string') {
    throw new TypeError(
      `'filename' must be of 'string' type, but `
        + `'${ type }' was passed`
    )
  }
  const extension = getExtensionFromFilename(filename)
  return getDirectoryFromExtension(extension)
}

class MimeType {

  static defaultType = 'application/octet-stream'

  static types = new Map(Object.entries({
    txt: 'text/plain',
    html: 'text/html',
    css: 'text/css',
    mjs: 'text/javascript',
  }))

  static getTypeFromFilename(filename) {
    const extension = getExtensionFromFilename(filename)
    return MimeType.getTypeFromExtension(extension)
  }

  static getTypeFromExtension(extension) {
    const type = typeof extension
    if (type !== 'string') {
      throw new TypeError(
        `'extension' must be of 'string' type, but `
          + `'${ type }' was passed`
      )
    }
    return MimeType.types.get(extension) ?? MimeType.defaultType
  }

}


async function serveStaticFile(
  response,
  filename,
  statusCode = 200
) {

  const mimeType  = MimeType.getTypeFromFilename(filename)
  const directory = getDirectoryFromFilename(filename)

  filename = resolve(directory, filename.slice(1))

  let fileHandle

  try {

    fileHandle = await open(filename)
    const stream = fileHandle.createReadStream()

    response.statusCode = statusCode
    response.setHeader('Content-Type', mimeType)

    // close stream
    stream.on(
      'close',
      () => fileHandle.close()
                      .catch((error) => console.error(
                        'Error closing file:', error)
                      )
    )

    // stream error handling
    stream.on('error', (error) => {
      console.error('Stream error:', error)
      response.destroy(error)
      fileHandle.close()
                .catch((error) => console.error(
                  'Error closing file:', error)
                )
    })

    stream.pipe(response)

  } catch (error) {
    if (fileHandle) {
      await fileHandle.close()
    }
    throw error
  }

}


const httpServer = new http.Server()

httpServer.on('request', async (request, response) => {

  try {

    let url =
      new URL(request.url, `http://${ request.headers.host }`)

    switch (url.pathname) {

      case '/home.html':
        return await serveStaticFile(response, '/error404.html')

      case '/':
        return await serveStaticFile(response, '/home.html')

      default:
        return await serveStaticFile(response, url.pathname)

    }

  } catch (error) {

    if (response.headersSent) {

      response.destroy()

    } else {

      response.statusCode = 500
      response.setHeader('Content-Type', 'text/plain')
      response.end('Internal Server Error')

    }

    console.error('Request handling error:', error)
  }

})

const server = httpServer.listen(port, host, () => {

  const { address, port } = server.address()

  const hostname = 'http://'
    + (address === '0.0.0.0' ? '127.0.0.1' : address)
    + (port === 80 ? '' : `:${ port }`)

  console.log(`server: start listen on ${ hostname }`)
})

