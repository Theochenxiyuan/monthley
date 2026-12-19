import { shallowRef } from 'vue';

type NoticeKind = 'success' | 'error' | 'warning' | 'info';
interface Notice {
  id: number;
  kind: NoticeKind;
  text: string;
}

export const notices = shallowRef<Notice[]>([]);
let nextId = 0;
function show(kind: NoticeKind, text: string) {
  notices.value = [...notices.value.slice(-2), { id: ++nextId, kind, text }];
}
export const notify = {
  success: (text: string) => show('success', text),
  error: (text: string) => show('error', text),
  warning: (text: string) => show('warning', text),
  info: (text: string) => show('info', text),
};

export const confirmation = shallowRef<{
  title: string;
  message: string;
  destructive: boolean;
  resolve: (answer: boolean) => void;
}>();

export function askConfirmation(title: string, message: string, destructive = false) {
  return new Promise<boolean>((resolve) => {
    confirmation.value?.resolve(false);
    confirmation.value = { title, message, destructive, resolve };
  });
}

export function finishConfirmation(answer: boolean) {
  confirmation.value?.resolve(answer);
  confirmation.value = undefined;
}
