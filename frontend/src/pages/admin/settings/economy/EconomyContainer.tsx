// plugged.host: Admin › Settings › Economy, one tab per part (docs/features/economy.md)
import { useForm } from '@mantine/form';
import { zod4Resolver } from 'mantine-form-zod-resolver';
import { useState } from 'react';
import { z } from 'zod';
import updateEconomySettings from '@/api/admin/settings/updateEconomySettings.ts';
import CopyOnClick from '@/elements/CopyOnClick.tsx';
import AdminSubContentContainer from '@/elements/containers/AdminSubContentContainer.tsx';
import { type FieldDef, FormEngine } from '@/elements/form-engine/index.ts';
import DatePickerInput from '@/elements/input/DatePickerInput.tsx';
import Group from '@/elements/layout/Group.tsx';
import Stack from '@/elements/layout/Stack.tsx';
import Code from '@/elements/typography/Code.tsx';
import Text from '@/elements/typography/Text.tsx';
import { adminSettingsEconomySchema } from '@/lib/schemas/admin/settings.ts';
import { liveValidation } from '@/plugins/form/liveValidation.ts';
import { useFormDraft } from '@/plugins/form/useFormDraft.ts';
import { useHydrateForm } from '@/plugins/form/useHydrateForm.ts';
import { useTranslations } from '@/providers/TranslationProvider.tsx';
import { useAdminStore } from '@/stores/admin.tsx';
import { useGlobalStore } from '@/stores/global.ts';
import SettingsSaveButton from '../SettingsSaveButton.tsx';
import { useSettingsSection } from '../useSettingsSection.ts';
import BadgesField from './BadgesField.tsx';
import SalePreview from './SalePreview.tsx';

type EconomyValues = z.infer<typeof adminSettingsEconomySchema>;

export type EconomyPart = 'store' | 'tokens' | 'memberships';

// What each tab edits. A tab saves the whole section: its own fields over what is stored, so an
// unsaved edit in another tab is neither sent nor lost.
const partFields: Record<EconomyPart, (keyof EconomyValues)[]> = {
  store: [
    'creditsEnabled',
    'startingCredits',
    'storeDiscount',
    'storeDiscountStarts',
    'storeDiscountEnds',
    'storeDiscountName',
    'storeDiscountCovers',
    'storeDiscountPeak',
    'storeDiscountLook',
    'cpuStep',
    'cpuPrice',
    'limitCpu',
    'memoryStep',
    'memoryPrice',
    'limitMemory',
    'diskStep',
    'diskPrice',
    'limitDisk',
    'priceFloor',
    'softLimit',
    'softMultiplier',
    'doubling',
  ],
  tokens: [
    'tokensEnabled',
    'dailyTokens',
    'panelAccessEnabled',
    'panelAccessTokens',
    'panelAccessDays',
    'badgesEnabled',
    'badgeTokens',
    'badges',
    'claimMinutes',
    'linkDecayPercent',
    'linkFloorPercent',
    'linkvertiseEnabled',
    'linkvertiseToken',
    'linkvertisePublisher',
    'linkvertiseWhitelist',
    'linkvertiseLink',
    'linkvertiseReward',
    'linkvertiseDailyCap',
    'vyloEnabled',
    'vyloApiKey',
    'vyloReward',
    'vyloDailyCap',
    'vyloMinSeconds',
    'cutyEnabled',
    'cutyApiKey',
    'cutyReward',
    'cutyDailyCap',
    'cutyMinSeconds',
    'shrinkearnEnabled',
    'shrinkearnApiKey',
    'shrinkearnReward',
    'shrinkearnDailyCap',
    'shrinkearnMinSeconds',
    'shrinkmeEnabled',
    'shrinkmeApiKey',
    'shrinkmeReward',
    'shrinkmeDailyCap',
    'shrinkmeMinSeconds',
    'adfocusEnabled',
    'adfocusApiKey',
    'adfocusReward',
    'adfocusDailyCap',
    'adfocusMinSeconds',
    'cpxResearchEnabled',
    'cpxResearchAppId',
    'cpxResearchSecret',
    'cpxResearchDailyCap',
    // plugged.host: the Tokens page's streak, double tokens, first-week tasks and referrals
    'streakEnabled',
    'streakRewards',
    'tokenBonusPercent',
    'tokenBonusName',
    'tokenBonusStarts',
    'tokenBonusEnds',
    'starterEnabled',
    'starterDays',
    'starterReward',
    'referralsEnabled',
    'referralReward',
    'referralThreshold',
    'referralMonthlyCap',
  ],
  memberships: [
    'membershipEnabled',
    'plusName',
    'plusplusName',
    'plusTokens',
    'plusDays',
    'plusplusTokens',
    'plusplusTokenDays',
    'plusplusCredits',
    'plusplusCreditDays',
    'bundleEnabled',
    'bundleUrl',
    'bundleName',
    'bundleSourceName',
    'bundleSecret',
    'plusBurstCores',
    'plusplusBurstCores',
    'endsSoonEnabled',
    'endsSoonHours',
    'autoRenewEnabled',
    'giftsEnabled',
    'giftsPerDay',
  ],
};

const titles = {
  store: 'pages.admin.settings.tabs.economy.page.storeTitle',
  tokens: 'pages.admin.settings.tabs.economy.page.tokensTitle',
  memberships: 'pages.admin.settings.tabs.economy.page.membershipsTitle',
} as const;

export default function EconomyContainer({ part }: { part: EconomyPart }) {
  const { t } = useTranslations();
  const economy = useAdminStore((state) => state.economy);
  const page = 'pages.admin.settings.tabs.economy.page.form';
  // plugged.host: what CPX Research calls once a survey is done or taken back, with its placeholders
  // (shared/src/earn.rs CpxPostback)
  const appUrl = useGlobalStore((state) => state.settings.app.url);
  const cpxResearchPostback = `${appUrl.replace(/\/+$/, '')}/api/earn/cpx-research?status={status}&trans_id={trans_id}&user_id={user_id}&amount_local={amount_local}&type={type}&ip_click={ip_click}&hash={secure_hash}`;
  const [stored, setStored] = useState(() => ({
    linkvertiseToken: economy.linkvertiseToken !== null,
    vyloApiKey: economy.vyloApiKey !== null,
    cutyApiKey: economy.cutyApiKey !== null,
    shrinkearnApiKey: economy.shrinkearnApiKey !== null,
    shrinkmeApiKey: economy.shrinkmeApiKey !== null,
    adfocusApiKey: economy.adfocusApiKey !== null,
    cpxResearchSecret: economy.cpxResearchSecret !== null,
    bundleSecret: economy.bundleSecret !== null,
  }));

  const form = useForm<EconomyValues>({
    initialValues: {
      ...economy,
      linkvertiseToken: '',
      vyloApiKey: '',
      cutyApiKey: '',
      shrinkearnApiKey: '',
      shrinkmeApiKey: '',
      adfocusApiKey: '',
      cpxResearchSecret: '',
      bundleSecret: '',
    },
    ...liveValidation,
    validate: zod4Resolver(adminSettingsEconomySchema),
  });

  // the secrets are never sent to the browser: an empty field keeps the stored one
  useHydrateForm(form, economy, (values: EconomyValues) => ({
    ...values,
    linkvertiseToken: '',
    vyloApiKey: '',
    cutyApiKey: '',
    shrinkearnApiKey: '',
    shrinkmeApiKey: '',
    adfocusApiKey: '',
    cpxResearchSecret: '',
    bundleSecret: '',
  }));
  useFormDraft(form, `economy.${part}`);

  // The stored secrets come back as "" (set) or null (not set): sent again, a set one is kept and an
  // unset one stays unset. Only the tokens tab sends what was typed.
  const schema = adminSettingsEconomySchema.transform(
    (values): EconomyValues => ({
      ...economy,
      ...(Object.fromEntries(partFields[part].map((field) => [field, values[field]])) as Partial<EconomyValues>),
    }),
  );

  const { loading, submit } = useSettingsSection({
    form,
    schema,
    storeKey: 'economy',
    update: (values) =>
      updateEconomySettings(values).then(() =>
        setStored((stored) => ({
          linkvertiseToken: stored.linkvertiseToken || !!values.linkvertiseToken,
          vyloApiKey: stored.vyloApiKey || !!values.vyloApiKey,
          cutyApiKey: stored.cutyApiKey || !!values.cutyApiKey,
          shrinkearnApiKey: stored.shrinkearnApiKey || !!values.shrinkearnApiKey,
          shrinkmeApiKey: stored.shrinkmeApiKey || !!values.shrinkmeApiKey,
          adfocusApiKey: stored.adfocusApiKey || !!values.adfocusApiKey,
          cpxResearchSecret: stored.cpxResearchSecret || !!values.cpxResearchSecret,
          bundleSecret: stored.bundleSecret || !!values.bundleSecret,
        })),
      ),
    successMessage: t('pages.admin.settings.tabs.economy.page.toast.updated', {}),
  });

  const secret = (isStored: boolean) => (isStored ? t(`${page}.secretStored`, {}) : t(`${page}.secretMissing`, {}));

  const number = (
    name: keyof EconomyValues & string,
    label: string,
    description: string | null,
    min: number,
    max: number,
    when?: (values: EconomyValues) => boolean,
  ): FieldDef<EconomyValues> => ({
    type: 'number',
    name,
    label,
    ...(description ? { description } : {}),
    required: true,
    props: { min, max },
    ...(when ? { when } : {}),
  });

  // plugged.host: tokens per link, up to 2 decimals (1.5 pays a whole token now and then, the rest is saved)
  const tokensPerLink = (
    name: keyof EconomyValues & string,
    label: string,
    when?: (values: EconomyValues) => boolean,
  ): FieldDef<EconomyValues> => ({
    type: 'number',
    name,
    label,
    required: true,
    props: { min: 0.01, max: 1000, step: 0.5, decimalScale: 2 },
    ...(when ? { when } : {}),
  });

  const credits = (values: EconomyValues) => values.creditsEnabled;
  const tokens = (values: EconomyValues) => values.tokensEnabled;
  const membership = (values: EconomyValues) => values.membershipEnabled;
  // plugged.host: the sale may cover the memberships too, so it shows while either is on
  const sale = (values: EconomyValues) => values.creditsEnabled || values.membershipEnabled;

  const fields: Record<EconomyPart, FieldDef<EconomyValues>[]> = {
    store: [
      {
        type: 'switch',
        name: 'creditsEnabled',
        label: t(`${page}.creditsEnabled`, {}),
        description: t(`${page}.creditsEnabledDescription`, {}),
      },
      number(
        'startingCredits',
        t(`${page}.startingCredits`, {}),
        t(`${page}.startingCreditsDescription`, {}),
        0,
        1_000_000,
        credits,
      ),
      // a sale on every price, with or without noprofit.space, between its start and its end
      { type: 'divider', name: 'discountDivider', label: t(`${page}.discountSection`, {}), when: sale },
      number('storeDiscount', t(`${page}.storeDiscount`, {}), t(`${page}.storeDiscountDescription`, {}), 0, 100, sale),
      // plugged.host: the store, the memberships or both (docs/features/economy.md#sales)
      {
        type: 'select',
        name: 'storeDiscountCovers',
        label: t(`${page}.storeDiscountCovers`, {}),
        description: t(`${page}.storeDiscountCoversDescription`, {}),
        options: [
          { value: 'store', label: t(`${page}.storeDiscountCoversStore`, {}) },
          { value: 'memberships', label: t(`${page}.storeDiscountCoversMemberships`, {}) },
          { value: 'both', label: t(`${page}.storeDiscountCoversBoth`, {}) },
        ],
        when: sale,
      },
      {
        type: 'text',
        name: 'storeDiscountName',
        label: t(`${page}.storeDiscountName`, {}),
        description: t(`${page}.storeDiscountNameDescription`, {}),
        when: sale,
      },
      {
        type: 'date',
        name: 'storeDiscountStarts',
        label: t(`${page}.storeDiscountStarts`, {}),
        description: t(`${page}.storeDiscountStartsDescription`, {}),
        props: { clearable: true },
        when: sale,
      },
      {
        type: 'date',
        name: 'storeDiscountEnds',
        label: t(`${page}.storeDiscountEnds`, {}),
        description: t(`${page}.storeDiscountEndsDescription`, {}),
        props: { clearable: true },
        when: sale,
      },
      // plugged.host: a sliding sale (shared/src/settings/economy.rs shaped_percent_on) and its look
      {
        type: 'custom',
        name: 'storeDiscountPeak',
        when: sale,
        render: (form) => (
          <DatePickerInput
            label={t(`${page}.storeDiscountPeak`, {})}
            description={t(`${page}.storeDiscountPeakDescription`, {})}
            clearable
            valueFormat='D MMM YYYY'
            value={form.values.storeDiscountPeak}
            onChange={(value) => form.setFieldValue('storeDiscountPeak', value ? value.slice(0, 10) : null)}
            error={form.errors.storeDiscountPeak}
          />
        ),
      },
      {
        type: 'select',
        name: 'storeDiscountLook',
        label: t(`${page}.storeDiscountLook`, {}),
        description: t(`${page}.storeDiscountLookDescription`, {}),
        options: [
          { value: 'plain', label: t(`${page}.storeDiscountLookPlain`, {}) },
          { value: 'holiday', label: t(`${page}.storeDiscountLookHoliday`, {}) },
        ],
        when: sale,
      },
      {
        type: 'custom',
        name: 'storeDiscountPreview',
        colSpan: 'full',
        when: (values) => sale(values) && !!values.storeDiscountPeak,
        render: (form) => <SalePreview values={form.values} />,
      },
      { type: 'divider', name: 'storeDivider', label: t(`${page}.storeSection`, {}), when: credits },
      {
        type: 'custom',
        name: 'storeNote',
        when: credits,
        render: () => (
          <Text size='sm' c='dimmed'>
            {t(`${page}.storeNote`, {})}
          </Text>
        ),
      },
      number('cpuStep', t(`${page}.cpuStep`, {}), t(`${page}.stepDescription`, {}), 0, 10_000, credits),
      number('cpuPrice', t(`${page}.cpuPrice`, {}), null, 0, 1_000_000, credits),
      number('limitCpu', t(`${page}.limitCpu`, {}), null, 1, 100_000, credits),
      number('memoryStep', t(`${page}.memoryStep`, {}), null, 0, 1_048_576, credits),
      number('memoryPrice', t(`${page}.memoryPrice`, {}), null, 0, 1_000_000, credits),
      number('limitMemory', t(`${page}.limitMemory`, {}), null, 1, 10_485_760, credits),
      number('diskStep', t(`${page}.diskStep`, {}), null, 0, 10_485_760, credits),
      number('diskPrice', t(`${page}.diskPrice`, {}), null, 0, 1_000_000, credits),
      number('limitDisk', t(`${page}.limitDisk`, {}), null, 1, 104_857_600, credits),
      number('priceFloor', t(`${page}.priceFloor`, {}), t(`${page}.priceFloorDescription`, {}), 0, 100, credits),
      number('softLimit', t(`${page}.softLimit`, {}), t(`${page}.softLimitDescription`, {}), 100, 1000, credits),
      number(
        'softMultiplier',
        t(`${page}.softMultiplier`, {}),
        t(`${page}.softMultiplierDescription`, {}),
        1,
        100,
        credits,
      ),
      number('doubling', t(`${page}.doubling`, {}), t(`${page}.doublingDescription`, {}), 1, 100, credits),
    ],
    tokens: [
      {
        type: 'switch',
        name: 'tokensEnabled',
        label: t(`${page}.tokensEnabled`, {}),
        description: t(`${page}.tokensEnabledDescription`, {}),
      },
      number('dailyTokens', t(`${page}.dailyTokens`, {}), t(`${page}.dailyTokensDescription`, {}), 0, 100, tokens),
      number('claimMinutes', t(`${page}.claimMinutes`, {}), t(`${page}.claimMinutesDescription`, {}), 1, 1440, tokens),
      number(
        'linkDecayPercent',
        t(`${page}.linkDecayPercent`, {}),
        t(`${page}.linkDecayPercentDescription`, {}),
        0,
        90,
        tokens,
      ),
      number(
        'linkFloorPercent',
        t(`${page}.linkFloorPercent`, {}),
        t(`${page}.linkFloorPercentDescription`, {}),
        1,
        100,
        tokens,
      ),

      { type: 'divider', name: 'panelAccessDivider', label: t(`${page}.panelAccessSection`, {}), when: tokens },
      {
        type: 'switch',
        name: 'panelAccessEnabled',
        label: t(`${page}.panelAccessEnabled`, {}),
        description: t(`${page}.panelAccessEnabledDescription`, {}),
        when: tokens,
      },
      number(
        'panelAccessTokens',
        t(`${page}.panelAccessTokens`, {}),
        t(`${page}.panelAccessTokensDescription`, {}),
        0,
        100_000,
        (values) => values.tokensEnabled && values.panelAccessEnabled,
      ),
      number(
        'panelAccessDays',
        t(`${page}.panelAccessDays`, {}),
        null,
        1,
        3650,
        (values) => values.tokensEnabled && values.panelAccessEnabled,
      ),

      // plugged.host: profile badges (docs/features/promos.md#profile-badges)
      { type: 'divider', name: 'badgesDivider', label: t(`${page}.badgesSection`, {}), when: tokens },
      {
        type: 'switch',
        name: 'badgesEnabled',
        label: t(`${page}.badgesEnabled`, {}),
        description: t(`${page}.badgesEnabledDescription`, {}),
        when: tokens,
      },
      number(
        'badgeTokens',
        t(`${page}.badgeTokens`, {}),
        t(`${page}.badgeTokensDescription`, {}),
        1,
        100_000,
        (values) => values.tokensEnabled && values.badgesEnabled,
      ),
      {
        type: 'custom',
        name: 'badgesField',
        colSpan: 'full',
        when: (values) => values.tokensEnabled && values.badgesEnabled,
        render: (form) => <BadgesField form={form} />,
      },

      { type: 'divider', name: 'earnDivider', label: t(`${page}.earnSection`, {}), when: tokens },
      // plugged.host: CPX Research's survey wall, first like on the Tokens page
      {
        type: 'switch',
        name: 'cpxResearchEnabled',
        label: t(`${page}.cpxResearchEnabled`, {}),
        description: t(`${page}.cpxResearchEnabledDescription`, {}),
        when: tokens,
      },
      {
        type: 'text',
        name: 'cpxResearchAppId',
        label: t(`${page}.cpxResearchAppId`, {}),
        when: (values) => values.tokensEnabled && values.cpxResearchEnabled,
      },
      {
        type: 'password',
        name: 'cpxResearchSecret',
        label: t(`${page}.cpxResearchSecret`, {}),
        description: secret(stored.cpxResearchSecret),
        props: { autoComplete: 'new-password' },
        when: (values) => values.tokensEnabled && values.cpxResearchEnabled,
      },
      number(
        'cpxResearchDailyCap',
        t(`${page}.cpxResearchDailyCap`, {}),
        t(`${page}.cpxResearchDailyCapDescription`, {}),
        0,
        1000,
        (values) => values.tokensEnabled && values.cpxResearchEnabled,
      ),
      {
        type: 'custom',
        name: 'cpxResearchPostback',
        colSpan: 'full',
        when: (values) => values.tokensEnabled && values.cpxResearchEnabled,
        render: () => (
          <Stack gap='xs'>
            <Text size='sm' fw={500}>
              {t(`${page}.cpxResearchPostback`, {})}
            </Text>
            <CopyOnClick content={cpxResearchPostback} className='w-full text-start'>
              <Code block dir='ltr' className='break-all whitespace-pre-wrap'>
                {cpxResearchPostback}
              </Code>
            </CopyOnClick>
            <Text size='sm' c='dimmed'>
              {t(`${page}.cpxResearchPostbackDescription`, {})}
            </Text>
            <Text size='sm' c='dimmed'>
              {t(`${page}.cpxResearchRewards`, {})}
            </Text>
          </Stack>
        ),
      },
      {
        type: 'switch',
        name: 'linkvertiseEnabled',
        label: t(`${page}.linkvertiseEnabled`, {}),
        description: t(`${page}.linkvertiseEnabledDescription`, {}),
        when: tokens,
      },
      {
        type: 'password',
        name: 'linkvertiseToken',
        label: t(`${page}.linkvertiseToken`, {}),
        description: secret(stored.linkvertiseToken),
        props: { autoComplete: 'new-password' },
        when: (values) => values.tokensEnabled && values.linkvertiseEnabled,
      },
      {
        type: 'text',
        name: 'linkvertisePublisher',
        label: t(`${page}.linkvertisePublisher`, {}),
        description: t(`${page}.linkvertisePublisherDescription`, {}),
        when: (values) => values.tokensEnabled && values.linkvertiseEnabled,
      },
      {
        type: 'text',
        name: 'linkvertiseWhitelist',
        label: t(`${page}.linkvertiseWhitelist`, {}),
        description: t(`${page}.linkvertiseWhitelistDescription`, {}),
        when: (values) => values.tokensEnabled && values.linkvertiseEnabled && !!values.linkvertisePublisher,
      },
      {
        type: 'text',
        name: 'linkvertiseLink',
        label: t(`${page}.linkvertiseLink`, {}),
        description: t(`${page}.linkvertiseLinkDescription`, { returnPlain: '{return}', returnB64: '{return_b64}' }),
        when: (values) => values.tokensEnabled && values.linkvertiseEnabled && !values.linkvertisePublisher,
      },
      tokensPerLink(
        'linkvertiseReward',
        t(`${page}.reward`, {}),
        (values) => values.tokensEnabled && values.linkvertiseEnabled,
      ),
      number(
        'linkvertiseDailyCap',
        t(`${page}.dailyCap`, {}),
        t(`${page}.dailyCapDescription`, {}),
        0,
        1000,
        (values) => values.tokensEnabled && values.linkvertiseEnabled,
      ),
      {
        type: 'switch',
        name: 'vyloEnabled',
        label: t(`${page}.vyloEnabled`, {}),
        description: t(`${page}.vyloEnabledDescription`, {}),
        when: tokens,
      },
      {
        type: 'password',
        name: 'vyloApiKey',
        label: t(`${page}.vyloApiKey`, {}),
        description: secret(stored.vyloApiKey),
        props: { autoComplete: 'new-password' },
        when: (values) => values.tokensEnabled && values.vyloEnabled,
      },
      tokensPerLink('vyloReward', t(`${page}.reward`, {}), (values) => values.tokensEnabled && values.vyloEnabled),
      number(
        'vyloDailyCap',
        t(`${page}.dailyCap`, {}),
        t(`${page}.dailyCapDescription`, {}),
        0,
        1000,
        (values) => values.tokensEnabled && values.vyloEnabled,
      ),
      number(
        'vyloMinSeconds',
        t(`${page}.vyloMinSeconds`, {}),
        t(`${page}.vyloMinSecondsDescription`, {}),
        0,
        600,
        (values) => values.tokensEnabled && values.vyloEnabled,
      ),
      {
        type: 'switch',
        name: 'cutyEnabled',
        label: t(`${page}.cutyEnabled`, {}),
        description: t(`${page}.cutyEnabledDescription`, {}),
        when: tokens,
      },
      {
        type: 'password',
        name: 'cutyApiKey',
        label: t(`${page}.cutyApiKey`, {}),
        description: secret(stored.cutyApiKey),
        props: { autoComplete: 'new-password' },
        when: (values) => values.tokensEnabled && values.cutyEnabled,
      },
      tokensPerLink('cutyReward', t(`${page}.reward`, {}), (values) => values.tokensEnabled && values.cutyEnabled),
      number(
        'cutyDailyCap',
        t(`${page}.dailyCap`, {}),
        t(`${page}.dailyCapDescription`, {}),
        0,
        1000,
        (values) => values.tokensEnabled && values.cutyEnabled,
      ),
      number(
        'cutyMinSeconds',
        t(`${page}.vyloMinSeconds`, {}),
        t(`${page}.vyloMinSecondsDescription`, {}),
        0,
        600,
        (values) => values.tokensEnabled && values.cutyEnabled,
      ),
      {
        type: 'switch',
        name: 'shrinkearnEnabled',
        label: t(`${page}.shrinkearnEnabled`, {}),
        description: t(`${page}.shrinkearnEnabledDescription`, {}),
        when: tokens,
      },
      {
        type: 'password',
        name: 'shrinkearnApiKey',
        label: t(`${page}.shrinkearnApiKey`, {}),
        description: secret(stored.shrinkearnApiKey),
        props: { autoComplete: 'new-password' },
        when: (values) => values.tokensEnabled && values.shrinkearnEnabled,
      },
      tokensPerLink(
        'shrinkearnReward',
        t(`${page}.reward`, {}),
        (values) => values.tokensEnabled && values.shrinkearnEnabled,
      ),
      number(
        'shrinkearnDailyCap',
        t(`${page}.dailyCap`, {}),
        t(`${page}.dailyCapDescription`, {}),
        0,
        1000,
        (values) => values.tokensEnabled && values.shrinkearnEnabled,
      ),
      number(
        'shrinkearnMinSeconds',
        t(`${page}.vyloMinSeconds`, {}),
        t(`${page}.vyloMinSecondsDescription`, {}),
        0,
        600,
        (values) => values.tokensEnabled && values.shrinkearnEnabled,
      ),
      {
        type: 'switch',
        name: 'shrinkmeEnabled',
        label: t(`${page}.shrinkmeEnabled`, {}),
        description: t(`${page}.shrinkmeEnabledDescription`, {}),
        when: tokens,
      },
      {
        type: 'password',
        name: 'shrinkmeApiKey',
        label: t(`${page}.shrinkmeApiKey`, {}),
        description: secret(stored.shrinkmeApiKey),
        props: { autoComplete: 'new-password' },
        when: (values) => values.tokensEnabled && values.shrinkmeEnabled,
      },
      tokensPerLink(
        'shrinkmeReward',
        t(`${page}.reward`, {}),
        (values) => values.tokensEnabled && values.shrinkmeEnabled,
      ),
      number(
        'shrinkmeDailyCap',
        t(`${page}.dailyCap`, {}),
        t(`${page}.dailyCapDescription`, {}),
        0,
        1000,
        (values) => values.tokensEnabled && values.shrinkmeEnabled,
      ),
      number(
        'shrinkmeMinSeconds',
        t(`${page}.vyloMinSeconds`, {}),
        t(`${page}.vyloMinSecondsDescription`, {}),
        0,
        600,
        (values) => values.tokensEnabled && values.shrinkmeEnabled,
      ),
      {
        type: 'switch',
        name: 'adfocusEnabled',
        label: t(`${page}.adfocusEnabled`, {}),
        description: t(`${page}.adfocusEnabledDescription`, {}),
        when: tokens,
      },
      {
        type: 'password',
        name: 'adfocusApiKey',
        label: t(`${page}.adfocusApiKey`, {}),
        description: secret(stored.adfocusApiKey),
        props: { autoComplete: 'new-password' },
        when: (values) => values.tokensEnabled && values.adfocusEnabled,
      },
      tokensPerLink(
        'adfocusReward',
        t(`${page}.reward`, {}),
        (values) => values.tokensEnabled && values.adfocusEnabled,
      ),
      number(
        'adfocusDailyCap',
        t(`${page}.dailyCap`, {}),
        t(`${page}.dailyCapDescription`, {}),
        0,
        1000,
        (values) => values.tokensEnabled && values.adfocusEnabled,
      ),
      number(
        'adfocusMinSeconds',
        t(`${page}.vyloMinSeconds`, {}),
        t(`${page}.vyloMinSecondsDescription`, {}),
        0,
        600,
        (values) => values.tokensEnabled && values.adfocusEnabled,
      ),

      // plugged.host: the daily streak (shared/src/streak.rs)
      { type: 'divider', name: 'streakDivider', label: t(`${page}.streakSection`, {}), when: tokens },
      {
        type: 'switch',
        name: 'streakEnabled',
        label: t(`${page}.streakEnabled`, {}),
        description: t(`${page}.streakEnabledDescription`, {}),
        when: tokens,
      },
      {
        type: 'text',
        name: 'streakRewards',
        label: t(`${page}.streakRewards`, {}),
        description: t(`${page}.streakRewardsDescription`, {}),
        required: true,
        when: (values) => values.tokensEnabled && values.streakEnabled,
      },

      // plugged.host: a double-token window, like the store's sale (shared/src/economy.rs token_bonus_at)
      { type: 'divider', name: 'bonusDivider', label: t(`${page}.bonusSection`, {}), when: tokens },
      number(
        'tokenBonusPercent',
        t(`${page}.tokenBonusPercent`, {}),
        t(`${page}.tokenBonusPercentDescription`, {}),
        0,
        1000,
        tokens,
      ),
      {
        type: 'text',
        name: 'tokenBonusName',
        label: t(`${page}.tokenBonusName`, {}),
        description: t(`${page}.tokenBonusNameDescription`, {}),
        when: tokens,
      },
      {
        type: 'date',
        name: 'tokenBonusStarts',
        label: t(`${page}.tokenBonusStarts`, {}),
        description: t(`${page}.tokenBonusStartsDescription`, {}),
        props: { clearable: true },
        when: tokens,
      },
      {
        type: 'date',
        name: 'tokenBonusEnds',
        label: t(`${page}.tokenBonusEnds`, {}),
        description: t(`${page}.tokenBonusEndsDescription`, {}),
        props: { clearable: true },
        when: tokens,
      },

      // plugged.host: the first-week tasks (shared/src/starter_tasks.rs)
      { type: 'divider', name: 'starterDivider', label: t(`${page}.starterSection`, {}), when: tokens },
      {
        type: 'switch',
        name: 'starterEnabled',
        label: t(`${page}.starterEnabled`, {}),
        description: t(`${page}.starterEnabledDescription`, {}),
        when: tokens,
      },
      number(
        'starterDays',
        t(`${page}.starterDays`, {}),
        t(`${page}.starterDaysDescription`, {}),
        0,
        365,
        (values) => values.tokensEnabled && values.starterEnabled,
      ),
      number(
        'starterReward',
        t(`${page}.starterReward`, {}),
        null,
        1,
        1000,
        (values) => values.tokensEnabled && values.starterEnabled,
      ),

      // plugged.host: referrals (shared/src/referrals.rs, docs/features/referrals.md)
      { type: 'divider', name: 'referralsDivider', label: t(`${page}.referralsSection`, {}), when: tokens },
      {
        type: 'switch',
        name: 'referralsEnabled',
        label: t(`${page}.referralsEnabled`, {}),
        description: t(`${page}.referralsEnabledDescription`, {}),
        when: tokens,
      },
      number(
        'referralReward',
        t(`${page}.referralReward`, {}),
        null,
        1,
        10_000,
        (values) => values.tokensEnabled && values.referralsEnabled,
      ),
      number(
        'referralThreshold',
        t(`${page}.referralThreshold`, {}),
        t(`${page}.referralThresholdDescription`, {}),
        1,
        100_000,
        (values) => values.tokensEnabled && values.referralsEnabled,
      ),
      number(
        'referralMonthlyCap',
        t(`${page}.referralMonthlyCap`, {}),
        t(`${page}.referralMonthlyCapDescription`, {}),
        0,
        1000,
        (values) => values.tokensEnabled && values.referralsEnabled,
      ),
    ],
    memberships: [
      {
        type: 'switch',
        name: 'membershipEnabled',
        label: t(`${page}.membershipEnabled`, {}),
        description: t(`${page}.membershipEnabledDescription`, {}),
      },
      {
        type: 'text',
        name: 'plusName',
        label: t(`${page}.plusName`, {}),
        description: t(`${page}.plusNameDescription`, {}),
        required: true,
        when: membership,
      },
      {
        type: 'text',
        name: 'plusplusName',
        label: t(`${page}.plusplusName`, {}),
        description: t(`${page}.plusplusNameDescription`, {}),
        required: true,
        when: membership,
      },
      number('plusTokens', t(`${page}.plusTokens`, {}), null, 0, 100_000, membership),
      number('plusDays', t(`${page}.plusDays`, {}), null, 1, 365, membership),
      number('plusplusTokens', t(`${page}.plusplusTokens`, {}), null, 0, 100_000, membership),
      number('plusplusTokenDays', t(`${page}.plusplusTokenDays`, {}), null, 1, 365, membership),
      number(
        'plusplusCredits',
        t(`${page}.plusplusCredits`, {}),
        t(`${page}.plusplusCreditsDescription`, {}),
        0,
        1_000_000,
        membership,
      ),
      number('plusplusCreditDays', t(`${page}.plusplusCreditDays`, {}), null, 1, 365, membership),
      number(
        'plusBurstCores',
        t(`${page}.plusBurstCores`, {}),
        t(`${page}.plusBurstCoresDescription`, {}),
        0,
        16,
        membership,
      ),
      number(
        'plusplusBurstCores',
        t(`${page}.plusplusBurstCores`, {}),
        t(`${page}.plusplusBurstCoresDescription`, {}),
        0,
        16,
        membership,
      ),
      // plugged.host: ends-soon notices, auto-renew and gifts (docs/features/economy.md#memberships)
      { type: 'divider', name: 'renewalsDivider', label: t(`${page}.renewalsSection`, {}), when: membership },
      {
        type: 'switch',
        name: 'endsSoonEnabled',
        label: t(`${page}.endsSoonEnabled`, {}),
        description: t(`${page}.endsSoonEnabledDescription`, {}),
        when: membership,
      },
      number(
        'endsSoonHours',
        t(`${page}.endsSoonHours`, {}),
        null,
        1,
        720,
        (values) => values.membershipEnabled && values.endsSoonEnabled,
      ),
      {
        type: 'switch',
        name: 'autoRenewEnabled',
        label: t(`${page}.autoRenewEnabled`, {}),
        description: t(`${page}.autoRenewEnabledDescription`, {}),
        when: membership,
      },
      {
        type: 'switch',
        name: 'giftsEnabled',
        label: t(`${page}.giftsEnabled`, {}),
        description: t(`${page}.giftsEnabledDescription`, {}),
        when: membership,
      },
      number(
        'giftsPerDay',
        t(`${page}.giftsPerDay`, {}),
        t(`${page}.giftsPerDayDescription`, {}),
        1,
        1000,
        (values) => values.membershipEnabled && values.giftsEnabled,
      ),
      // plugged.host: a membership on another panel that comes with the second one
      // (shared/src/membership_bundle.rs)
      { type: 'divider', name: 'bundleDivider', label: t(`${page}.bundleSection`, {}), when: membership },
      {
        type: 'switch',
        name: 'bundleEnabled',
        label: t(`${page}.bundleEnabled`, {}),
        description: t(`${page}.bundleEnabledDescription`, {}),
        when: membership,
      },
      {
        type: 'text',
        name: 'bundleUrl',
        label: t(`${page}.bundleUrl`, {}),
        description: t(`${page}.bundleUrlDescription`, {}),
        required: true,
        when: (values) => values.membershipEnabled && values.bundleEnabled,
      },
      {
        type: 'text',
        name: 'bundleName',
        label: t(`${page}.bundleName`, {}),
        description: t(`${page}.bundleNameDescription`, {}),
        required: true,
        when: (values) => values.membershipEnabled && values.bundleEnabled,
      },
      {
        type: 'text',
        name: 'bundleSourceName',
        label: t(`${page}.bundleSourceName`, {}),
        description: t(`${page}.bundleSourceNameDescription`, {}),
        required: true,
        when: (values) => values.membershipEnabled && values.bundleEnabled,
      },
      {
        type: 'password',
        name: 'bundleSecret',
        label: t(`${page}.bundleSecret`, {}),
        description: `${secret(stored.bundleSecret)} ${t(`${page}.bundleSecretDescription`, {})}`,
        props: { autoComplete: 'new-password' },
        when: (values) => values.membershipEnabled && values.bundleEnabled,
      },
    ],
  };

  return (
    <AdminSubContentContainer title={t(titles[part], {})} titleOrder={2}>
      <form onSubmit={form.onSubmit(submit)}>
        <FormEngine form={form} fields={fields[part]} />

        <Group mt='md'>
          <SettingsSaveButton loading={loading} disabled={!form.isValid()} />
        </Group>
      </form>
    </AdminSubContentContainer>
  );
}
