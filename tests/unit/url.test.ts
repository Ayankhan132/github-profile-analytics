import { describe, expect, it, beforeEach } from 'vitest';
import {
  getUserQueryParam,
  normalizeAndValidateUsername,
  sanitizeExternalUrl,
  setUserQueryParam,
} from '../../src/lib/url';

describe('normalizeAndValidateUsername', () => {
  it('accepts valid plain usernames', () => {
    expect(normalizeAndValidateUsername('octocat')).toEqual({
      valid: true,
      username: 'octocat',
    });
    expect(normalizeAndValidateUsername('maya-lin-dev')).toEqual({
      valid: true,
      username: 'maya-lin-dev',
    });
    expect(normalizeAndValidateUsername('a')).toEqual({
      valid: true,
      username: 'a',
    });
    expect(normalizeAndValidateUsername('a'.repeat(39))).toEqual({
      valid: true,
      username: 'a'.repeat(39),
    });
  });

  it('strips whitespace, leading @, and GitHub profile URLs', () => {
    expect(normalizeAndValidateUsername('  @octocat  ')).toEqual({
      valid: true,
      username: 'octocat',
    });
    expect(
      normalizeAndValidateUsername('https://github.com/maya-lin-dev/'),
    ).toEqual({
      valid: true,
      username: 'maya-lin-dev',
    });
    expect(
      normalizeAndValidateUsername('http://www.github.com/octocat?tab=repositories'),
    ).toEqual({
      valid: true,
      username: 'octocat',
    });
    expect(normalizeAndValidateUsername('github.com/nordic-ui-labs')).toEqual({
      valid: true,
      username: 'nordic-ui-labs',
    });
  });

  it('rejects empty, over-long, or malformed usernames', () => {
    expect(normalizeAndValidateUsername('').valid).toBe(false);
    expect(normalizeAndValidateUsername('   ').valid).toBe(false);
    expect(normalizeAndValidateUsername('-leading').valid).toBe(false);
    expect(normalizeAndValidateUsername('trailing-').valid).toBe(false);
    expect(normalizeAndValidateUsername('double--hyphen').valid).toBe(false);
    expect(normalizeAndValidateUsername('has space').valid).toBe(false);
    expect(normalizeAndValidateUsername('user_name').valid).toBe(false);
    expect(normalizeAndValidateUsername('a'.repeat(40)).valid).toBe(false);
  });

  it('rejects reserved non-profile GitHub URLs like /topics/ or /explore', () => {
    const topicsRoot = normalizeAndValidateUsername('https://github.com/topics/');
    expect(topicsRoot.valid).toBe(false);
    expect(topicsRoot.error).toMatch(/topics/i);

    const topicsSub = normalizeAndValidateUsername('https://github.com/topics/ui-ux');
    expect(topicsSub.valid).toBe(false);
    expect(topicsSub.error).toMatch(/not a user or org profile/i);

    expect(normalizeAndValidateUsername('github.com/explore').valid).toBe(false);
    expect(normalizeAndValidateUsername('https://github.com/settings/profile').valid).toBe(false);
  });
});

describe('sanitizeExternalUrl', () => {
  it('allows http and https URLs and normalizes missing schemes', () => {
    expect(sanitizeExternalUrl('https://mayalin.dev')).toBe('https://mayalin.dev/');
    expect(sanitizeExternalUrl('http://example.com/path')).toBe('http://example.com/path');
    expect(sanitizeExternalUrl('mayalin.dev')).toBe('https://mayalin.dev/');
  });

  it('blocks dangerous schemes and empty strings', () => {
    expect(sanitizeExternalUrl('javascript:alert(1)')).toBeNull();
    expect(sanitizeExternalUrl('JAVASCRIPT:void(0)')).toBeNull();
    expect(sanitizeExternalUrl('data:text/html,<script>alert(1)</script>')).toBeNull();
    expect(sanitizeExternalUrl('vbscript:msgbox(1)')).toBeNull();
    expect(sanitizeExternalUrl('')).toBeNull();
    expect(sanitizeExternalUrl('   ')).toBeNull();
    expect(sanitizeExternalUrl(null)).toBeNull();
    expect(sanitizeExternalUrl(undefined)).toBeNull();
  });
});

describe('user query param helpers', () => {
  beforeEach(() => {
    window.history.replaceState(null, '', '/');
  });

  it('reads and writes ?user= query parameter cleanly', () => {
    expect(getUserQueryParam('?user=octocat')).toBe('octocat');
    expect(getUserQueryParam('?other=1')).toBeNull();
    expect(getUserQueryParam('?user=%20%20')).toBeNull();

    setUserQueryParam('maya-lin-dev');
    expect(window.location.search).toBe('?user=maya-lin-dev');
    expect(getUserQueryParam()).toBe('maya-lin-dev');

    setUserQueryParam(null);
    expect(window.location.search).toBe('');
    expect(getUserQueryParam()).toBeNull();
  });
});
