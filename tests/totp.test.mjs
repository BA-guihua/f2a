import assert from 'node:assert/strict';
import {
  buildOtpAuthUri,
  decodeBase32,
  formatCode,
  generateHOTP,
  generateTOTP,
  normalizeBase32,
  parseOtpAuthUri,
} from '../src/totp.js';

const enc = new TextEncoder();

function bytesToHex(bytes) {
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

async function runTests() {
  let passed = 0;
  const check = async (name, fn) => {
    await fn();
    passed += 1;
    console.log(`PASS: ${name}`);
  };

  // 1. Base32 解码边界测试
  await check('Base32 normalize & decode', () => {
    assert.equal(normalizeBase32(' jbsw-y3dp ehpk 3pxp === '), 'JBSWY3DPEHPK3PXP');
    assert.equal(Buffer.from(decodeBase32('MZXW6===')).toString('utf8'), 'foo');
    assert.equal(Buffer.from(decodeBase32('MZXW6YTBOI')).toString('utf8'), 'foobar');
    assert.equal(Buffer.from(decodeBase32('jbsw y3dp')).toString('utf8'), 'Hello');
    assert.throws(() => decodeBase32(''), /不能为空/);
    assert.throws(() => decodeBase32('ABCD1890'), /非法字符/);
  });

  // 2. RFC 4226 Appendix D 全部 10 组 HOTP 向量
  await check('RFC 4226 Appendix D HOTP vectors (WebCrypto & PureJS)', async () => {
    const secret = enc.encode('12345678901234567890');
    const expected = [
      '755224', '287082', '359152', '969429', '338314',
      '254676', '287922', '162583', '399871', '520489',
    ];
    for (let i = 0; i < expected.length; i += 1) {
      const cWeb = await generateHOTP(secret, BigInt(i), { algorithm: 'SHA1', digits: 6 });
      const cJs = await generateHOTP(secret, BigInt(i), { algorithm: 'SHA1', digits: 6, forcePureJs: true });
      assert.equal(cWeb, expected[i], `WebCrypto counter=${i}`);
      assert.equal(cJs, expected[i], `PureJS counter=${i}`);
    }
  });

  // 3. RFC 6238 Appendix B 官方全部 TOTP 向量（SHA1 / SHA256 / SHA512）
  await check('RFC 6238 Appendix B TOTP vectors (SHA1 / SHA256 / SHA512)', async () => {
    const secrets = {
      SHA1: enc.encode('12345678901234567890'),
      SHA256: enc.encode('12345678901234567890123456789012'),
      SHA512: enc.encode('1234567890123456789012345678901234567890123456789012345678901234'),
    };
    const vectors = [
      [59, 'SHA1', '94287082'],
      [59, 'SHA256', '46119246'],
      [59, 'SHA512', '90693936'],
      [1111111109, 'SHA1', '07081804'],
      [1111111109, 'SHA256', '68084774'],
      [1111111109, 'SHA512', '25091201'],
      [1111111111, 'SHA1', '14050471'],
      [1111111111, 'SHA256', '67062674'],
      [1111111111, 'SHA512', '99943326'],
      [1234567890, 'SHA1', '89005924'],
      [1234567890, 'SHA256', '91819424'],
      [1234567890, 'SHA512', '93441116'],
      [2000000000, 'SHA1', '69279037'],
      [2000000000, 'SHA256', '90698825'],
      [2000000000, 'SHA512', '38618901'],
      [20000000000, 'SHA1', '65353130'],
      [20000000000, 'SHA256', '77737706'],
      [20000000000, 'SHA512', '47863826'],
    ];

    for (const [sec, alg, expected] of vectors) {
      const rWeb = await generateTOTP({
        secret: secrets[alg],
        algorithm: alg,
        digits: 8,
        period: 30,
        timestamp: sec * 1000,
      });
      const rJs = await generateTOTP({
        secret: secrets[alg],
        algorithm: alg,
        digits: 8,
        period: 30,
        timestamp: sec * 1000,
        forcePureJs: true,
      });
      assert.equal(rWeb.code, expected, `WebCrypto t=${sec} alg=${alg}`);
      assert.equal(rJs.code, expected, `PureJS t=${sec} alg=${alg}`);
    }
  });

  // 4. nextCode & remaining calculation
  await check('TOTP nextCode and remaining calculation', async () => {
    const rNow = await generateTOTP({
      secret: 'JBSWY3DPEHPK3PXP',
      timestamp: 1700000005 * 1000,
    });
    const rNext = await generateTOTP({
      secret: 'JBSWY3DPEHPK3PXP',
      timestamp: 1700000035 * 1000,
    });
    assert.equal(rNow.nextCode, rNext.code);
    assert.ok(rNow.remaining > 0 && rNow.remaining <= 30);
    assert.equal(formatCode('123456'), '123 456');
    assert.equal(formatCode('12345678'), '1234 5678');
  });

  // 5. URI 解析与构造（含 GitHub 格式与异常）
  await check('parseOtpAuthUri & buildOtpAuthUri', () => {
    const gh = parseOtpAuthUri('otpauth://totp/GitHub:BA-guihua?secret=jbswy3dpehpk3pxp&issuer=GitHub');
    assert.deepEqual(gh, {
      issuer: 'GitHub',
      account: 'BA-guihua',
      secret: 'JBSWY3DPEHPK3PXP',
      algorithm: 'SHA1',
      digits: 6,
      period: 30,
    });

    const encoded = parseOtpAuthUri('otpauth://totp/My%20App:user%40example.com?secret=MZXW6YTBOI&algorithm=SHA-256&digits=8&period=60');
    assert.equal(encoded.issuer, 'My App');
    assert.equal(encoded.account, 'user@example.com');
    assert.equal(encoded.algorithm, 'SHA256');
    assert.equal(encoded.digits, 8);
    assert.equal(encoded.period, 60);

    const rebuilt = buildOtpAuthUri(gh);
    assert.deepEqual(parseOtpAuthUri(rebuilt), gh);

    assert.throws(() => parseOtpAuthUri('otpauth://hotp/Test:a?secret=JBSWY3DPEHPK3PXP&counter=0'), /HOTP/);
    assert.throws(() => parseOtpAuthUri('otpauth-migration://offline?data=abc'), /Google Authenticator/);
    assert.throws(() => parseOtpAuthUri('https://github.com'), /otpauth:\/\//);
  });

  console.log(`\nALL ${passed} TEST SUITES PASSED (HMAC key bytes sanity=${bytesToHex(decodeBase32('MZXW6==='))})`);
}

runTests().catch((err) => {
  console.error('TEST FAILED:', err);
  process.exit(1);
});
