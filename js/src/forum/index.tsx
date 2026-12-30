import app from 'flarum/forum/app';
import { extend } from 'flarum/common/extend';
import Icon from 'flarum/common/components/Icon';
import extractText from 'flarum/common/utils/extractText';
import type Mithril from 'mithril';
import type ItemList from 'flarum/common/utils/ItemList';
import type LogInModal from 'flarum/forum/components/LogInModal';
import type SignUpModal from 'flarum/forum/components/SignUpModal';
import type ChangeEmailModal from 'flarum/forum/components/ChangeEmailModal';

interface PasswordToggleState {
  showPassword?: boolean;
}

type PasswordModal = (LogInModal | SignUpModal | ChangeEmailModal) & PasswordToggleState;

const PASSWORD_MODAL_PATHS = [
  'flarum/forum/components/LogInModal',
  'flarum/forum/components/SignUpModal',
  'flarum/forum/components/ChangeEmailModal',
] as const;

function isVnode(node: unknown): node is Mithril.Vnode<Record<string, unknown>, unknown> {
  return typeof node === 'object' && node !== null && 'tag' in node;
}

function wrapPasswordInput(node: unknown, isVisible: boolean, onToggle: () => void): Mithril.Children {
  if (Array.isArray(node)) {
    return node.map((child) => wrapPasswordInput(child, isVisible, onToggle));
  }

  if (!isVnode(node) || typeof node.tag !== 'string') {
    return node as Mithril.Children;
  }

  if (node.tag === 'input' && node.attrs?.name === 'password' && (node.attrs?.type === 'password' || node.attrs?.type === 'text')) {
    const label = extractText(
      app.translator.trans(isVisible ? 'huseyinfiliz-show-password.forum.hide_password' : 'huseyinfiliz-show-password.forum.show_password')
    );

    const passwordInput: Mithril.Vnode<Record<string, unknown>, unknown> = {
      ...node,
      attrs: {
        ...node.attrs,
        type: isVisible ? 'text' : 'password',
      },
    };

    return (
      <div className="ShowPassword-wrapper">
        {passwordInput}
        <button
          type="button"
          className="ShowPassword-toggle"
          aria-label={label}
          aria-pressed={isVisible ? 'true' : 'false'}
          title={label}
          disabled={Boolean(node.attrs?.disabled)}
          onclick={onToggle}
        >
          <Icon name={isVisible ? 'fas fa-eye-slash' : 'fas fa-eye'} />
        </button>
      </div>
    );
  }

  if (node.children === undefined || node.children === null) {
    return node;
  }

  const wrappedChildren = wrapPasswordInput(node.children, isVisible, onToggle);
  const children: Mithril.ChildArrayOrPrimitive | undefined =
    wrappedChildren === null || wrappedChildren === undefined
      ? undefined
      : Array.isArray(wrappedChildren) || typeof wrappedChildren !== 'object'
        ? wrappedChildren
        : [wrappedChildren];

  return {
    ...node,
    children,
  };
}

app.initializers.add('huseyinfiliz-show-password', () => {
  PASSWORD_MODAL_PATHS.forEach((modalPath) => {
    extend<PasswordModal, 'oninit'>(modalPath, 'oninit', function (this: PasswordModal) {
      this.showPassword = false;
    });

    extend<PasswordModal, 'fields'>(modalPath, 'fields', function (this: PasswordModal, items: ItemList<unknown> | ItemList<Mithril.Children>) {
      if (!items.has('password')) {
        return;
      }

      const isVisible = Boolean(this.showPassword);
      const wrapped = wrapPasswordInput(items.get('password'), isVisible, () => {
        this.showPassword = !this.showPassword;
      });

      items.setContent('password', wrapped);
    });
  });
});
