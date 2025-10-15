
// file: server.mjs

import http from 'node:http'
import { extname } from 'node:path'
import { open } from 'node:fs/promises'

const port = 6969
const host = '0.0.0.0'


class MimeType {

  static defaultType = 'application/octet-stream'

  static types = new Map(Object.entries({
    txt: 'text/plain',
    html: 'text/html',
    css: 'text/css',
    mjs: 'text/javascript',
  }))

  static fromFileName(filename) {
    const ext = extname(filename).slice(1)
    return MimeType.types.get(ext) ?? MimeType.defaultType
  }

}


async function serveStaticFile(
  response,
  filename,
  statusCode = 200
) {

  let fileHandle
  const mimeType = MimeType.fromFileName(filename)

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

    const url =
      new URL(request.url, `http://${ request.headers.host }`)

    if (url.pathname === '/') {
      await serveStaticFile(response, 'index.html')
    }

    else if (url.pathname === '/index.mjs') {
      await serveStaticFile(response, 'index.mjs')
    }

    else {
      await serveStaticFile(response, 'error404.html', 404)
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

