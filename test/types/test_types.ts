/*
 * Compile-only test of the generated declarations in the types folder. It
 * uses the package through the "types" field in package.json, as a
 * TypeScript user does. Run it with "npm run test:types".
 */
import { parseXdd, serializeXdd, exportOD, DataType } from '../..';
import type { EdsModel, EdsEntry } from '../..';

const model: EdsModel = parseXdd('<xml />');
const productName: string | undefined = model.deviceInfo.productName;
const entry: EdsEntry | undefined = model.objects[0x1000];
const isU32: boolean = entry?.dataType === DataType.UNSIGNED32;
const xml: string = serializeXdd(model, 'device.xdd');
const od: { header: string, source: string } = exportOD(model, 'OD');

// @ts-expect-error The model is an object, not text.
serializeXdd('text');

// @ts-expect-error The XDD content is a string.
parseXdd(42);

// @ts-expect-error The result has no member of this name.
od.notAMember;

export { productName, isU32, xml, od };
