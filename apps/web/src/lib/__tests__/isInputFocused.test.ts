import { isInputFocused } from '../isInputFocused';

describe('isInputFocused', () => {
  afterEach(() => {
    document.body.innerHTML = '';
    // Reset focus to body
    document.body.focus();
  });

  test('returns false when nothing is focused', () => {
    expect(isInputFocused()).toBe(false);
  });

  test('returns true when an <input> is focused', () => {
    const input = document.createElement('input');
    document.body.appendChild(input);
    input.focus();
    expect(isInputFocused()).toBe(true);
  });

  test('returns true when a <textarea> is focused', () => {
    const textarea = document.createElement('textarea');
    document.body.appendChild(textarea);
    textarea.focus();
    expect(isInputFocused()).toBe(true);
  });

  test('returns true when a <select> is focused', () => {
    const select = document.createElement('select');
    document.body.appendChild(select);
    select.focus();
    expect(isInputFocused()).toBe(true);
  });

  test('returns true when a contenteditable element is focused', () => {
    const div = document.createElement('div');
    div.setAttribute('contenteditable', 'true');
    div.tabIndex = 0; // ensure focusable in jsdom
    document.body.appendChild(div);
    div.focus();
    // Our function checks getAttribute('contenteditable') as fallback
    expect(document.activeElement).toBe(div);
    expect(isInputFocused()).toBe(true);
  });

  test('returns false when a regular div is focused', () => {
    const div = document.createElement('div');
    div.tabIndex = 0; // make it focusable
    document.body.appendChild(div);
    div.focus();
    expect(isInputFocused()).toBe(false);
  });

  test('returns false when a button is focused', () => {
    const btn = document.createElement('button');
    document.body.appendChild(btn);
    btn.focus();
    expect(isInputFocused()).toBe(false);
  });
});
