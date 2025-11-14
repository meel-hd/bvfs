import 'fake-indexeddb/auto';
import { VirtualFS } from '../src/bvfs.js';
import { SimpleCrypto } from '../src/crypto.js';

describe('VirtualFS', () => {
  let vfs;

  beforeEach(async () => {
    vfs = new VirtualFS();
    await vfs.init();
  });

  test('creates root directory automatically', async () => {
    const rootStat = await vfs.stat('/');
    expect(rootStat.type).toBe('dir');
  });

  test('creates and reads a file', async () => {
    await vfs.mkdir('/docs');
    await vfs.writeFile('/docs/file.txt', 'hello');
    const content = await vfs.readFile('/docs/file.txt');
    expect(content).toBe('hello');
  });

  test('throws if parent directory missing', async () => {
    await expect(vfs.writeFile('/nope/file.txt', 'x'))
      .rejects.toThrow(/Parent directory/);
  });

  test('lists files in a directory', async () => {
    await vfs.mkdir('/notes');
    await vfs.writeFile('/notes/a.txt', 'A');
    await vfs.writeFile('/notes/b.txt', 'B');
    const files = await vfs.readdir('/notes');
    expect(files.sort()).toEqual(['a.txt', 'b.txt']);
  });

  test('stat returns correct metadata', async () => {
    await vfs.mkdir('/data');
    const stat = await vfs.stat('/data');
    expect(stat.type).toBe('dir');
    expect(stat.path).toBe('/data');
  });

  test('deletes a file', async () => {
    await vfs.mkdir('/tmp');
    await vfs.writeFile('/tmp/f.txt', 'data');
    await vfs.deleteFile('/tmp/f.txt');
    await expect(vfs.readFile('/tmp/f.txt')).rejects.toThrow('File not found');
  });

  test('removes directory recursively', async () => {
    await vfs.mkdir('/projects');
    await vfs.mkdir('/projects/demo');
    await vfs.writeFile('/projects/demo/file.js', 'code');
    await vfs.rmdir('/projects', { recursive: true });
    await expect(vfs.stat('/projects')).rejects.toThrow('Path not found');
  });

  test('refuses to remove non-empty dir without recursive', async () => {
    await vfs.mkdir('/test');
    await vfs.writeFile('/test/f.txt', 'x');
    await expect(vfs.rmdir('/test')).rejects.toThrow(/not empty/);
  });

  test('works with encryption', async () => {
    const vfsEnc = new VirtualFS({ encryptor: new SimpleCrypto('key123') });
    await vfsEnc.init();
    await vfsEnc.mkdir('/enc');
    await vfsEnc.writeFile('/enc/msg.txt', 'secret');
    const content = await vfsEnc.readFile('/enc/msg.txt');
    expect(content).toBe('secret');
  });

  test('cache speeds up repeated reads', async () => {
    const spy = jest.spyOn(vfs.store, 'get');
    await vfs.mkdir('/cache');
    await vfs.writeFile('/cache/f.txt', 'fast');
    await vfs.readFile('/cache/f.txt');
    await vfs.readFile('/cache/f.txt');
    expect(spy).toHaveBeenCalledTimes(1); // only first read hits IndexedDB
  });
});b