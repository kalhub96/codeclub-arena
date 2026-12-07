import { describe, expect, it } from 'vitest';
import { csvCell, sourceOf } from '../src/services/adminDashboard.js';

describe('admin dashboard helpers', () => {
  it('a member with an invite joined by QR code, one without joined by the bot link', () => {
    expect(sourceOf(7)).toBe('qr');
    expect(sourceOf(null)).toBe('link');
  });
  it('CSV cells are quoted when needed', () => {
    expect(csvCell('Abel Tesfaye')).toBe('Abel Tesfaye');
    expect(csvCell('Abel, Tesfaye')).toBe('"Abel, Tesfaye"');
    expect(csvCell('say "hi"')).toBe('"say ""hi"""');
    expect(csvCell(2018)).toBe('2018');
    expect(csvCell(null)).toBe('');
  });
  it('CSV cells cannot run as spreadsheet formulas', () => {
    expect(csvCell('=HYPERLINK("http://x")')).toBe(`"'=HYPERLINK(""http://x"")"`);
    expect(csvCell('+1')).toBe("'+1");
    expect(csvCell('@admin')).toBe("'@admin");
  });
});
