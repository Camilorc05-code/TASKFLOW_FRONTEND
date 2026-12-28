/**
 * Compatibilidad entre Chrome Translate y React.
 *
 * Cuando Chrome traduce un texto, envuelve el nodo de texto de React en
 * elementos <font> (frecuentemente anidados). React conserva la referencia
 * original al nodo de texto; al actualizar o desmontar ese contenido llama a
 * removeChild/insertBefore sobre un padre que ya no es el esperado y lanza
 * `NotFoundError`, desmontando la aplicación.
 *
 * En lugar de prohibir la traducción de los contenedores dinámicos
 * (translate="no") o reescribir el DOM en cada mutación —lo que podría
 * interferir con el observador del propio traductor— este guard actúa
 * únicamente en el momento en que React tropieza con un nodo movido:
 * desenrolla los <font> del traductor, reintenta la operación y, si el
 * traductor había reemplazado el nodo original, absorbe solo ese
 * NotFoundError para que React no desmonte #root.
 *
 * No altera textos, estilos ni funcionalidad; ErrorBoundary permanece como
 * última red de seguridad.
 */

function isTranslationFont(node) {
  if (node.nodeType !== Node.ELEMENT_NODE || node.tagName !== 'FONT') return false
  if (node.hasAttribute('translate')) return false
  return Array.from(node.childNodes).every(
    child =>
      child.nodeType === Node.TEXT_NODE ||
      (child.nodeType === Node.ELEMENT_NODE && child.tagName === 'FONT')
  )
}

function unwrapTranslationFonts(scope) {
  const fonts = Array.from(scope.querySelectorAll('font'))
  // De adentro hacia afuera: Chrome anida <font> dentro de <font>.
  for (let i = fonts.length - 1; i >= 0; i -= 1) {
    const font = fonts[i]
    const parent = font.parentNode
    if (!parent || !isTranslationFont(font)) continue
    while (font.firstChild) parent.insertBefore(font.firstChild, font)
    parent.removeChild(font)
  }
}

function hasTranslationFonts(node) {
  return node.nodeType === Node.ELEMENT_NODE && !!node.querySelector?.('font')
}

export function installTranslateGuard() {
  if (Node.prototype.__taskFlowTranslateGuard) return () => {}

  const nativeRemoveChild = Node.prototype.removeChild
  const nativeInsertBefore = Node.prototype.insertBefore

  Node.prototype.removeChild = function (child) {
    try {
      return nativeRemoveChild.call(this, child)
    } catch (error) {
      if (error?.name !== 'NotFoundError' || !hasTranslationFonts(this)) throw error
      unwrapTranslationFonts(this)
      try {
        return nativeRemoveChild.call(this, child)
      } catch (retryError) {
        // El traductor reemplazó el nodo original: React puede continuar.
        if (retryError?.name === 'NotFoundError') return child
        throw retryError
      }
    }
  }

  Node.prototype.insertBefore = function (newNode, refNode) {
    try {
      return nativeInsertBefore.call(this, newNode, refNode)
    } catch (error) {
      if (error?.name !== 'NotFoundError' || !hasTranslationFonts(this)) throw error
      unwrapTranslationFonts(this)
      try {
        return nativeInsertBefore.call(this, newNode, refNode)
      } catch (retryError) {
        if (retryError?.name === 'NotFoundError') {
          return nativeInsertBefore.call(this, newNode, null)
        }
        throw retryError
      }
    }
  }

  Node.prototype.__taskFlowTranslateGuard = true
  return () => {
    Node.prototype.removeChild = nativeRemoveChild
    Node.prototype.insertBefore = nativeInsertBefore
    delete Node.prototype.__taskFlowTranslateGuard
  }
}
