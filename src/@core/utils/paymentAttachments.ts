// Single payment ki attachments (sirf png / jpg / jpeg). Image screen par nahi dikhti, sirf naam aur extension dikhte hain.
// Har file chhoti (max 1024 px, quality 0.7) JPEG ban kar `data:image/jpeg;base64,...` me jati hai (png bhi), taake base64 chhota rahe.

export const ATTACHMENT_RULES = {
  maxFiles: 10,
  maxBytes: 5 * 1024 * 1024, // 5 MB, asli file par (compress se pehle)
  extensions: ['png', 'jpg', 'jpeg'],
  // Base64 chhota rakhne ke liye bari image ko lambi taraf se itne pixels tak chhota kiya jata hai
  maxDimension: 1024,
  jpegQuality: 0.7
}

const MIME_BY_EXTENSION: Record<string, string> = {
  png: 'image/png',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg'
}

export const getFileExtension = (name: string): string => {
  const index = name.lastIndexOf('.')

  return index < 0 ? '' : name.slice(index + 1).toLowerCase()
}

// Compress ke baad har image JPEG hoti hai, aur backend naam ki extension aur content ka match check karta hai.
// Is liye PNG ka naam .png se .jpg kar ke bheja jata hai (jpg / jpeg ka naam wahi rehta hai)
export const getUploadFileName = (name: string): string => name.replace(/\.png$/i, '.jpg')

// Galat ho to error message, theek ho to null. Duplicate sirf bilkul same naam par hota hai (FAIZAN.png aur faizan.png alag hain)
export const validateAttachment = (file: File, existing: { name: string }[]): string | null => {
  if (existing.length >= ATTACHMENT_RULES.maxFiles) {
    return `You can attach a maximum of ${ATTACHMENT_RULES.maxFiles} files.`
  }

  const extension = getFileExtension(file.name)

  if (!ATTACHMENT_RULES.extensions.includes(extension) || (file.type && !Object.values(MIME_BY_EXTENSION).includes(file.type))) {
    return 'Only PNG, JPG and JPEG files are allowed.'
  }

  if (file.size === 0) return 'This file is empty.'

  if (file.size > ATTACHMENT_RULES.maxBytes) {
    return `File size must not exceed ${ATTACHMENT_RULES.maxBytes / (1024 * 1024)} MB.`
  }

  // `existing` me wo naam hote hain jo upload hue (yani PNG ka .jpg wala naam)
  if (existing.some(item => item.name === getUploadFileName(file.name))) {
    return 'This file has already been attached.'
  }

  return null
}

const loadImage = (file: Blob) =>
  new Promise<HTMLImageElement>((resolve, reject) => {
    const url = URL.createObjectURL(file)
    const image = new Image()

    image.onload = () => {
      URL.revokeObjectURL(url)
      resolve(image)
    }
    image.onerror = () => {
      URL.revokeObjectURL(url)
      reject(new Error('This file is not a valid image.'))
    }
    image.src = url
  })

const canvasToBlob = (canvas: HTMLCanvasElement, type: string, quality?: number) =>
  new Promise<Blob | null>(resolve => canvas.toBlob(resolve, type, quality))

const blobToDataUrl = (blob: Blob) =>
  new Promise<string>((resolve, reject) => {
    const reader = new FileReader()

    reader.onload = () => resolve(String(reader.result))
    reader.onerror = () => reject(new Error('Unable to read the file.'))
    reader.readAsDataURL(blob)
  })

// File ko chhota kar ke JPEG base64 me badalta hai. Naam wahi rehta hai jo user ne upload kiya (request me naam alag se jata hai).
// Sirf wo JPEG jis ka compress version asli se bara ho, asli file hi use hoti hai.
export const fileToBase64 = async (file: File): Promise<string> => {
  const image = await loadImage(file) // kharab / jali file yahin pakri jati hai

  const longestSide = Math.max(image.naturalWidth, image.naturalHeight)
  const scale = longestSide > ATTACHMENT_RULES.maxDimension ? ATTACHMENT_RULES.maxDimension / longestSide : 1

  const canvas = document.createElement('canvas')

  canvas.width = Math.max(1, Math.round(image.naturalWidth * scale))
  canvas.height = Math.max(1, Math.round(image.naturalHeight * scale))

  const context = canvas.getContext('2d')

  if (!context) throw new Error('Unable to process this image.')

  // PNG ka transparent hissa JPEG me kala ho jata hai, isliye pehle safed background
  context.fillStyle = '#ffffff'
  context.fillRect(0, 0, canvas.width, canvas.height)
  context.drawImage(image, 0, 0, canvas.width, canvas.height)

  const compressed = await canvasToBlob(canvas, 'image/jpeg', ATTACHMENT_RULES.jpegQuality)

  if (!compressed) throw new Error('Unable to process this image.')

  const isJpeg = getFileExtension(file.name) !== 'png'
  const best = isJpeg && file.size < compressed.size ? file : compressed
  const dataUrl = await blobToDataUrl(best)

  return `data:image/jpeg;base64,${dataUrl.slice(dataUrl.indexOf(',') + 1)}`
}
