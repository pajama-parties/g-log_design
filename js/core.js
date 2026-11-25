/* 이벤트 연결 (한 번만 등록하고, 화면 HTML에 적힌 data-* 이름으로 함수를 찾아 실행해요)
     data-action="이름"   클릭      → GL.on('이름', function (el, event) {})
     data-input="이름"    입력 중    → GL.onInput('이름', function (el, event) {})
     data-change="이름"   값 변경    → GL.onChange('이름', function (el, event) {})
     data-submit="이름"   폼 제출    → GL.onSubmit('이름', function (form, event) {})
   화면을 다시 그린 뒤에도 따로 이벤트를 다시 붙일 필요가 없어요. */
(function () {
  'use strict';

  var GL = (window.GL = window.GL || {});

  var click = {}, input = {}, change = {}, submit = {};
  GL.on = function (name, fn) { click[name] = fn; };
  GL.onInput = function (name, fn) { input[name] = fn; };
  GL.onChange = function (name, fn) { change[name] = fn; };
  GL.onSubmit = function (name, fn) { submit[name] = fn; };

  function find(e, attr) {
    return e.target.closest ? e.target.closest('[' + attr + ']') : null;
  }

  document.addEventListener('click', function (e) {
    var el = find(e, 'data-action');
    if (el && !el.disabled) {
      var fn = click[el.getAttribute('data-action')];
      if (fn) fn(el, e);
      return;
    }
    // 모달 바깥(어두운 배경)을 누르면 닫아요
    if (e.target.hasAttribute && e.target.hasAttribute('data-modal-backdrop') && GL.modal) GL.modal.close();
  });

  document.addEventListener('input', function (e) {
    var el = find(e, 'data-input');
    if (!el) return;
    var fn = input[el.getAttribute('data-input')];
    if (fn) fn(el, e);
  });

  document.addEventListener('change', function (e) {
    var el = find(e, 'data-change');
    if (!el) return;
    var fn = change[el.getAttribute('data-change')];
    if (fn) fn(el, e);
  });

  document.addEventListener('submit', function (e) {
    var form = find(e, 'data-submit');
    if (!form) return;
    e.preventDefault();
    var fn = submit[form.getAttribute('data-submit')];
    if (fn) fn(form, e);
  });

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && GL.modal) GL.modal.close();
  });

  /* 공통 동작 */
  GL.on('modal-close', function () { GL.modal.close(); });
})();
