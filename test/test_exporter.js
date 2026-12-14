'use strict';

const chai   = require('chai');
const { exportOD, ObjectType, AccessType, DataType } = require('..');
const expect = chai.expect;

/**
 * Export one VAR at 0x2000 and return its initializer and its OD object.
 * @param {object} entry - fields of the VAR entry.
 * @returns {{init: string|null, attribute: string, dataLength: number,
 *     dataOrig: string}} the parts of OD.c for the entry.
 */
function exportVar(entry) {
    const model = {
        fileInfo: {},
        deviceInfo: {},
        objects: {
            0x2000: {
                parameterName: 'Value',
                objectType: ObjectType.VAR,
                accessType: AccessType.READ_WRITE,
                ...entry,
            },
        },
    };

    const { source } = exportOD(model);
    const init = source.match(/\.x2000_value = (.*?),?\n/);
    const obj = source.match(/\.o_2000_value = \{\s*\.dataOrig = (.*?),\s*\.attribute = (.*?),\s*\.dataLength = (\d+)/);
    return {
        init: init ? init[1] : null,
        dataOrig: obj[1],
        attribute: obj[2],
        dataLength: Number(obj[3]),
    };
}

/**
 * Parse a C byte array initializer such as {0x01, 0x02}.
 * @param {string} init - the initializer.
 * @returns {number[]} the values.
 */
function bytes(init) {
    return init.replace(/[{}]/g, '').split(',').map(v => Number(v.trim()));
}

describe('exportOD', function () {
    it('gives UNSIGNED56 7 bytes', function () {
        const out = exportVar({ dataType: DataType.UNSIGNED56, defaultValue: '0x01020304050607' });
        expect(out.dataLength).to.equal(7);
        expect(bytes(out.init)).to.deep.equal([7, 6, 5, 4, 3, 2, 1]);
    });

    it('keeps each digit of a 64-bit default value', function () {
        const out = exportVar({ dataType: DataType.UNSIGNED64, defaultValue: '0x123456789ABCDEF0' });
        expect(BigInt(out.init)).to.equal(0x123456789ABCDEF0n);

        const signed = exportVar({ dataType: DataType.INTEGER64, defaultValue: '-0x123456789ABCDEF0' });
        expect(BigInt(signed.init)).to.equal(-0x123456789ABCDEF0n);
    });

    it('reads an OCTET_STRING as hexadecimal bytes with no prefix', function () {
        const out = exportVar({ dataType: DataType.OCTET_STRING, defaultValue: '0102030405060708' });
        expect(out.dataLength).to.equal(8);
        expect(bytes(out.init)).to.deep.equal([1, 2, 3, 4, 5, 6, 7, 8]);
    });

    it('gives an odd number of OCTET_STRING digits a leading zero', function () {
        const zero = exportVar({ dataType: DataType.OCTET_STRING, defaultValue: '0' });
        expect(zero.dataLength).to.equal(1);
        expect(bytes(zero.init)).to.deep.equal([0]);

        const out = exportVar({ dataType: DataType.OCTET_STRING, defaultValue: '0x102' });
        expect(bytes(out.init)).to.deep.equal([0x01, 0x02]);
    });

    it('does not read an OCTET_STRING that is not hexadecimal', function () {
        expect(() => exportVar({ dataType: DataType.OCTET_STRING, defaultValue: 'xyz' })).to.throw();
    });

    it('gives a UNICODE_STRING storage', function () {
        const out = exportVar({ dataType: DataType.UNICODE_STRING, defaultValue: 'Hi', stringLength: 4 });
        expect(out.dataOrig).to.not.equal('NULL');
        expect(out.dataLength).to.equal(8);
        expect(bytes(out.init)).to.deep.equal([0x48, 0x69, 0, 0, 0]);
        expect(out.attribute.split(' | ')).to.include.members(['ODA_STR', 'ODA_MB']);
    });

    it('lets SDO read a const object, and not write it', function () {
        const out = exportVar({ dataType: DataType.UNSIGNED32, accessType: 'const', defaultValue: '1' });
        expect(out.attribute.split(' | ')).to.include('ODA_SDO_R')
            .and.not.include('ODA_SDO_RW');
    });

    it('gives a $NODEID formula its base value', function () {
        const out = exportVar({ dataType: DataType.UNSIGNED32, defaultValue: '$NODEID+0x600' });
        expect(Number(out.init)).to.equal(0x600);
    });

    it('converts a TIME_OF_DAY date to days and milliseconds since 1984', function () {
        const out = exportVar({ dataType: DataType.TIME_OF_DAY, defaultValue: '1984-01-03T00:00:01.000Z' });
        const raw = Buffer.from(bytes(out.init));
        expect(raw.readUInt32LE(0)).to.equal(1000);
        expect(raw.readUInt16LE(4)).to.equal(2);
    });

    it('converts a TIME_DIFFERENCE in milliseconds to days and milliseconds', function () {
        // 1 day, 1 hour, 1 minute, 1.001 seconds
        const out = exportVar({ dataType: DataType.TIME_DIFFERENCE, defaultValue: '90061001' });
        const raw = Buffer.from(bytes(out.init));
        expect(raw.readUInt32LE(0)).to.equal(3661001);
        expect(raw.readUInt16LE(4)).to.equal(1);
    });
});
