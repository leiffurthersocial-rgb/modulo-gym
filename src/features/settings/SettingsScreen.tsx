import { Page } from '@/ui/Page';

export default function SettingsScreen() {
  return (
    <Page title="Settings">
      <div className="px-4 text-[15px] text-text-2">
        Modulo Gym {__APP_VERSION__}
      </div>
    </Page>
  );
}
