import { buildShareMessage, buildShareUrl, parseShareInput } from '../lib/share';

describe('share messages', () => {
  it('builds the deep-link URL', () => {
    expect(buildShareUrl('Ab12Cd')).toBe('resono://shared/Ab12Cd');
  });

  it('builds the exact share message format', () => {
    expect(buildShareMessage('Late Night', 'Ab12Cd')).toBe(
      'Listen to Late Night on Resono: resono://shared/Ab12Cd (code: Ab12Cd)',
    );
  });
});

describe('parseShareInput', () => {
  it('accepts a bare code', () => {
    expect(parseShareInput('Ab12Cd')).toBe('Ab12Cd');
    expect(parseShareInput('  Ab12Cd  ')).toBe('Ab12Cd');
  });

  it('parses a resono:// deep link', () => {
    expect(parseShareInput('resono://shared/Ab12Cd')).toBe('Ab12Cd');
  });

  it('parses a full share message via the (code: …) tag', () => {
    expect(parseShareInput('Listen to Late Night on Resono: resono://shared/Ab12Cd (code: Ab12Cd)')).toBe('Ab12Cd');
  });

  it('parses https universal links with /shared/ or /s/ paths', () => {
    expect(parseShareInput('https://api.resono.app/playlists/shared/Zz99')).toBe('Zz99');
    expect(parseShareInput('http://example.com/s/Qq77?utm=x')).toBe('Qq77');
  });

  it('rejects garbage', () => {
    expect(parseShareInput('')).toBeNull();
    expect(parseShareInput('   ')).toBeNull();
    expect(parseShareInput('not a code at all')).toBeNull();
    expect(parseShareInput('ab')).toBeNull(); // too short
    expect(parseShareInput('has spaces 123')).toBeNull();
  });
});
