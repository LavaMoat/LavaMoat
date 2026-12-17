/* eslint-disable no-unused-vars, n/no-unsupported-features/node-builtins */
/* global xyz: true, zzz, a, b, c, z: true, abc: true, manifest, Float16Array */

const { EOL } = require('node:os')
const { default: test } = require('ava')
const deepEqual = require('deep-equal')
const { inspectGlobals } = require('../src/index')

test('fnToCodeBlock utility works', (t) => {
  const src = fnToCodeBlock(() => {
    1 + 2 + 3
  })

  t.is(src, `(() => {${EOL}    1 + 2 + 3${EOL}  })()`)
})

testInspect(
  'detects float typed arrays, which are not primordials',
  {},
  () => {
    const a = new Float64Array(1)
    const b = new Float32Array(1)
    const c = new Float16Array(1)
  },
  {
    Float64Array: 'read',
    Float32Array: 'read',
    Float16Array: 'read',
  }
)

testInspect(
  'does not detect integer typed arrays, which are primordials',
  {},
  () => {
    const a = new Uint8Array(1)
    const b = new Int32Array(1)
    const c = new BigInt64Array(1)
  },
  {}
)

testInspect(
  'detects global reads',
  {},
  () => {
    const x = xyz(function (a) {
      return a
    })(abc)
  },
  {
    xyz: 'read',
    abc: 'read',
  }
)

testInspect(
  'doesnt detect "this"',
  {},
  () => {
    const x = this
  },
  {}
)

testInspect(
  'doesnt detect properties on "this"',
  {},
  () => {
    this.xyz
  },
  {}
)

testInspect(
  'detects reads on globalRefs',
  {
    globalRefs: ['zzz'],
  },
  () => {
    const x = zzz.abc
  },
  {
    abc: 'read',
  }
)

testInspect(
  'detects reads on multiple globalRefs',
  {
    globalRefs: ['a', 'b', 'c'],
  },
  () => {
    const x = a.x + b.y * c.z
  },
  {
    x: 'read',
    y: 'read',
    z: 'read',
  }
)

testInspect(
  'detects implicit global writes',
  {},
  () => {
    xyz = true
  },
  {
    xyz: 'write',
  }
)

testInspect(
  'detects implicit global writes with mixed usage',
  {},
  () => {
    z = xyz
    xyz = (function (a) {
      return a
    })(abc)
  },
  {
    xyz: 'write',
    abc: 'read',
    z: 'write',
  }
)

testInspect(
  'detects assignment to property on globalRefs',
  {
    globalRefs: ['zzz'],
  },
  () => {
    zzz.abc = true
  },
  {
    abc: 'write',
  }
)

testInspect(
  'never suggest access to full globalRef',
  {
    globalRefs: ['zzz'],
  },
  () => {
    const x = zzz
  },
  {}
)

testInspect(
  'detects combined globalRef assignment and reads',
  {
    globalRefs: ['zzz'],
  },
  () => {
    zzz.abc = xyz.abc
  },
  {
    abc: 'write',
    'xyz.abc': 'read',
  }
)

testInspect(
  'not picking up assignments to non-global matching globalRef name',
  {
    globalRefs: ['xyz'],
  },
  () => {
    const xyz = {}
    xyz.abc
  },
  {}
)

testInspect(
  'elevating computed property lookups to globalRef 1',
  {
    globalRefs: ['abc'],
  },
  () => {
    const key = 'hello'
    abc.xyz[key]
  },
  {
    xyz: 'read',
  }
)

testInspect(
  'elevating computed property lookups to globalRef 2',
  {
    globalRefs: ['abc'],
  },
  () => {
    const key = 'hello'
    abc.xyz.ijk[key]
  },
  {
    'xyz.ijk': 'read',
  }
)

testInspect(
  'picking up mixed explicit and computed property lookups',
  {
    globalRefs: ['window'],
  },
  () => {
    const key = 'hello'
    window.location[key]
    window.location.href
  },
  {
    location: 'read',
  }
)

testInspect(
  'not picking up js language features',
  {
    globalRefs: ['window'],
  },
  () => {
    Object
    window.Object
  },
  {}
)

testInspect(
  'ignore globalRef without property lookup',
  {
    globalRefs: ['window'],
  },
  () => {
    // XXX: this is probably wrong.  either use `typeof window === 'undefined'` or `window === undefined`
    // eslint-disable-next-line no-constant-binary-expression, valid-typeof
    typeof window === undefined
  },
  {}
)

testInspect(
  'get granular platform api',
  {},
  () => {
    document.createElement('blink')
    location.href
    navigator.userAgent
  },
  {
    'document.createElement': 'read',
    'location.href': 'read',
    'navigator.userAgent': 'read',
  }
)

testInspect(
  'get granular platform api when nested under global',
  {
    globalRefs: ['window'],
  },
  () => {
    window.location.href
  },
  {
    'location.href': 'read',
  }
)

testInspect(
  'take platform api, up to computed',
  {
    globalRefs: ['window'],
  },
  () => {
    const key = 'hello'
    document.body.children[key]
    window.location.href[key]
  },
  {
    'document.body.children': 'read',
    'location.href': 'read',
  }
)

testInspect(
  'raise globals to highest used',
  {},
  () => {
    location.href
    location
    document.body.children
    document.body.children.indexOf
  },
  {
    location: 'read',
    'document.body.children': 'read',
  }
)

testInspect(
  'correctly finds deep "process.env" reference',
  {},
  () => {
    process.env.READABLE_STREAM === 'disable'
  },
  {
    'process.env.READABLE_STREAM': 'read',
  }
)

testInspect(
  'read access to object implies write access to properties',
  {},
  () => {
    const x = location
    location.href = 'website'
  },
  {
    location: 'read',
  }
)

testInspect(
  'object destructuring',
  {
    globalRefs: ['globalThis'],
  },
  () => {
    const { abc } = globalThis
    const xyz = globalThis.xyz
  },
  {
    abc: 'read',
    xyz: 'read',
  }
)

testInspect(
  'object destructuring with branching',
  {
    globalRefs: ['globalThis'],
  },
  () => {
    const {
      y: { z },
      w,
    } = globalThis.x
  },
  {
    'x.y.z': 'read',
    'x.w': 'read',
  }
)

testInspect(
  'array destructuring',
  {
    globalRefs: ['globalThis'],
  },
  () => {
    const [one, two, three] = globalThis.snakes
  },
  {
    'snakes.0': 'read',
    'snakes.1': 'read',
    'snakes.2': 'read',
  }
)

testInspect(
  'complex mixed destructuring',
  {
    globalRefs: ['globalThis'],
  },
  () => {
    const [
      { name: primaryThingName },
      { name: secondaryThingName, ...secondaryThingProps },
      {
        name: [...tertiaryThingName],
      },
    ] = globalThis.things
  },
  {
    'things.0.name': 'read',
    'things.1': 'read',
    'things.2.name': 'read',
  }
)

testInspect(
  'paths stop at computed props',
  {
    globalRefs: ['globalThis'],
  },
  () => {
    const key = Math.random()
    const { b, c } = globalThis[key].a
    const { [key]: y, z } = globalThis.x
  },
  {
    x: 'read',
  }
)

testInspect(
  'new intrinsics like BigInt are ignored',
  {
    globalRefs: ['globalThis'],
  },
  () => {
    BigInt(123)
  },
  {}
)

testInspect(
  'object destructuring 2',
  {
    globalRefs: ['globalThis'],
  },
  () => {
    const {
      source: {
        location: {
          npm: { filePath, iconPath },
        },
      },
    } = manifest
  },
  {
    'manifest.source.location.npm.filePath': 'read',
    'manifest.source.location.npm.iconPath': 'read',
  }
)

testInspect(
  'optional chaining',
  {
    globalRefs: ['globalThis'],
  },
  () => {
    manifest.source?.location?.npm?.filePath
  },
  {
    'manifest.source.location.npm.filePath': 'read',
  }
)

testInspect(
  'class properties',
  {},
  () => {
    class X {
      y = 123
      z
      why() {
        return this.y
      }
    }
  },
  {}
)

testInspect(
  'passing global to function',
  {},
  () => {
    function getHref(doc) {
      return doc.location.href
    }

    const href = getHref(document)

    console.log(href)
  },
  {
    'console.log': 'read',
    'document.location.href': 'read',
  }
)

testInspect(
  'passing global to different functions',
  {},
  () => {
    function getHref(doc) {
      return doc.location.href
    }

    function getElement(doc) {
      return doc.activeElement
    }

    const href = getHref(document)
    const element = getElement(document)

    console.log(element, href)
  },
  {
    'console.log': 'read',
    'document.activeElement': 'read',
    'document.location.href': 'read',
  }
)

testInspect(
  'passing multiple globals to function',
  {},
  () => {
    function logHref(console, doc) {
      console.log(doc.location.href)
    }

    logHref(console, document)
  },
  {
    'console.log': 'read',
    'document.location.href': 'read',
  }
)

testInspect(
  'passing global to function with redeclaration',
  {},
  () => {
    function getElement(doc) {
      let document = doc
      return document.activeElement
    }

    const element = getElement(document)

    console.log(element)
  },
  {
    'console.log': 'read',
    document: 'read',
  }
)

testInspect(
  'passing global to function declared twice',
  {},
  () => {
    function getElement(doc) {
      return doc.activeElement
    }

    function nested() {
      const element = getElement(document)
      console.log(element)

      function getElement(doc) {
        return doc.location.href
      }
    }
  },
  {
    'console.log': 'read',
    'document.location.href': 'read',
  }
)

testInspect(
  'passing global to function with write',
  {},
  () => {
    function overwriteElement(doc) {
      doc.activeElement = null
    }

    overwriteElement(document)
  },
  {
    'document.activeElement': 'write',
  }
)

testInspect(
  'passing global to function expression callee',
  {},
  () => {
    const getHref = function (doc) {
      return doc.location.href
    }

    const href = getHref(document)
    console.log(href)
  },
  {
    'console.log': 'read',
    'document.location.href': 'read',
  }
)

testInspect(
  'passing global to arrow function callee',
  {},
  () => {
    const getHref = (doc) => doc.location.href
    const href = getHref(document)
    console.log(href)
  },
  {
    'console.log': 'read',
    'document.location.href': 'read',
  }
)

testInspect(
  'does not break when callee not readable',
  {},
  () => {
    const getHref = require('./getHref')
    const href = getHref(document)
    console.log(href)
  },
  {
    'console.log': 'read',
    document: 'read',
    require: 'read',
  }
)

testInspect(
  'falls back to the global when the parameter is unused or missing',
  {},
  () => {
    function unused(doc) {}
    function missing() {}
    unused(document)
    missing(location)
  },
  {
    document: 'read',
    location: 'read',
  }
)

testInspect(
  'tracks multiple uses of a function parameter',
  {},
  () => {
    function inspect(doc) {
      doc.location.href
      doc.activeElement
    }
    inspect(document)
  },
  {
    'document.location.href': 'read',
    'document.activeElement': 'read',
  }
)

testInspect(
  'passing global to member-expression callee',
  {},
  () => {
    const api = {
      getHref(doc) {
        return doc.location.href
      },
    }
    const href = api.getHref(document)
    console.log(href)
  },
  {
    'console.log': 'read',
    'document.location.href': 'read',
  },
  test.failing
)

testInspect(
  'naive behavior: attributes usage after parameter reassignment to global argument',
  {},
  () => {
    const fake = { location: { href: 'https://example.invalid' } }

    function getHref(doc) {
      doc = fake
      return doc.location.href
    }

    const href = getHref(document)
    console.log(href)
  },
  {
    'console.log': 'read',
    'document.location.href': 'read',
  }
)

function testInspect(label, opts, fn, expectedResultObj, testFn = test) {
  testFn(label, (t) => {
    const src = fnToCodeBlock(fn)
    const result = inspectGlobals(src, opts)
    const resultSorted = [...result.entries()].sort(sortBy(0))
    const expectedSorted = Object.entries(expectedResultObj).sort(sortBy(0))

    // for debugging
    if (!deepEqual(resultSorted, expectedSorted)) {
      ;(label, opts)
      // eslint-disable-next-line no-debugger
      debugger
    }

    t.deepEqual(resultSorted, expectedSorted)
  })
}

function sortBy(key) {
  return (a, b) => {
    const vA = a[key]
    const vB = b[key]
    if (vA === vB) {
      return 0
    }
    return vA > vB ? 1 : -1
  }
}

function fnToCodeBlock(fn) {
  return `(${fn})()`
}
