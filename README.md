# canopen-xdd

This library reads and writes CANopen XDD files. An XDD (XML Device
Description) is the XML file that describes the object dictionary of a
CANopen device. CiA 311 defines the format.

The library runs in Node.js and in the browser. It does not use `fs` or
`path`. It takes XDD text as a string and gives XDD text back as a string, so
your code reads and writes the files.

The library can also export an object dictionary as the `OD.h` and `OD.c`
source files of [CANopenNode](https://github.com/CANopenNode/CANopenNode) V4.

## Related projects

This library is one part of a set of CANopen tools.

- [node-canopen](https://github.com/Daxbot/node-canopen) is a CANopen stack
  for Node.js. It uses this library to load the object dictionary of a device
  from an XDD file.
- [node-canopen-editor](https://github.com/Daxbot/node-canopen-editor) is an
  editor for EDS, XDD and CANopenNode `OD.h`/`OD.c` files. It runs in the
  browser and as a desktop app. It uses this library to read and write XDD
  files and to export `OD.h`/`OD.c` files.
- [node-canopen-eds](https://github.com/Daxbot/node-canopen-eds) reads and
  writes EDS files (the INI format of CiA 306). It uses the same plain model
  as this library, so you can convert between the two formats.

## Install

```sh
npm install canopen-xdd
```

The package includes TypeScript declarations.

## Usage

The library works on the plain model of canopen-eds. The model is a plain
JavaScript object that holds the file information, the device information and
the object dictionary of one device. `parseXdd` makes a model from XDD text,
and `serializeXdd` makes XDD text from a model. The
[canopen-eds README](https://github.com/Daxbot/node-canopen-eds#use-the-plain-model)
describes the model, and the `EdsModel` type in canopen-eds gives all of its
fields.

### Read an XDD file

```js
const fs = require('fs');
const { parseXdd } = require('canopen-xdd');

const model = parseXdd(fs.readFileSync('device.xdd', 'utf8'));

console.log(model.deviceInfo.productName);
console.log(model.objects[0x1018]);
```

If the text is not a valid XDD file, `parseXdd` throws an error.

### Write an XDD file

```js
const fs = require('fs');
const { serializeXdd } = require('canopen-xdd');

fs.writeFileSync('device.xdd', serializeXdd(model, 'device.xdd'));
```

The second argument of `serializeXdd` is optional. If you give it, the
function writes that value as the file name in the XML.

### Convert between EDS and XDD

```js
const fs = require('fs');
const { parseEds, serializeEds } = require('canopen-eds');
const { parseXdd, serializeXdd } = require('canopen-xdd');

// EDS to XDD
const fromEds = parseEds(fs.readFileSync('device.eds', 'utf8'));
fs.writeFileSync('device.xdd', serializeXdd(fromEds, 'device.xdd'));

// XDD to EDS
const fromXdd = parseXdd(fs.readFileSync('device.xdd', 'utf8'));
fs.writeFileSync('device.eds', serializeEds(fromXdd));
```

### Export CANopenNode source files

```js
const fs = require('fs');
const { parseXdd, exportOD } = require('canopen-xdd');

const model = parseXdd(fs.readFileSync('device.xdd', 'utf8'));
const { header, source } = exportOD(model, 'OD');

fs.writeFileSync('OD.h', header);
fs.writeFileSync('OD.c', source);
```

The second argument of `exportOD` is the base file name without an
extension. The files use it in the `#include` lines and in the include guard.
The default is `OD`. `exportOD` also accepts an `Eds` object from canopen-eds.

CANopenEditor writes two CANopenNode properties into XDD files. The library
keeps `CO_storageGroup` in the `storageLocation` field of an object, for
example `RAM` or `PERSIST_COMM`. It keeps `CO_stringLengthMin`, the minimum
buffer size of a string, in the `stringLength` field.

### Use the model with node-canopen

```js
const fs = require('fs');
const { ObjectDictionary } = require('canopen');
const { parseXdd, serializeXdd } = require('canopen-xdd');

const text = fs.readFileSync('device.xdd', 'utf8');
const od = new ObjectDictionary(parseXdd(text));

const out = serializeXdd(od.toModel());
```

`ObjectDictionary.fromFile` also reads files with the `.xdd`, `.xdc` and
`.xml` extensions through this library.

The library also exports `ObjectType`, `AccessType` and `DataType` from
canopen-eds, so you can make model entries without a second import. For other
work on the model, import canopen-eds. Examples are `validateEds`, the entry
functions such as `createVarEntry`, and the PDO functions such as `getTxPdos`.

## Development

```sh
npm test            # run the mocha tests
npm run lint        # run eslint
npm run types       # build the TypeScript declarations in types/
npm run test:types  # build the declarations and type-check the tests
```

## License

MIT. Refer to [LICENSE](LICENSE).
