import { DefinedTranslations, defineEnglishItem, defineTranslations } from 'shared';

let extensionTranslations: Record<string, unknown> = {};
try {
  extensionTranslations = import.meta.glob('../extensions/*/src/translations.ts', { eager: true });
} catch {
  // Ignore
}

const baseTranslations = defineTranslations({
  items: {
    byte: defineEnglishItem('Byte', 'Bytes'),
    user: defineEnglishItem('User', 'Users'),
    file: defineEnglishItem('File', 'Files'),
    directory: defineEnglishItem('Directory', 'Directories'),
    server: defineEnglishItem('Server', 'Servers'),
    sshKey: defineEnglishItem('SSH Key', 'SSH Keys'),
    asset: defineEnglishItem('Asset', 'Assets'),
    node: defineEnglishItem('Node', 'Nodes'),
    databaseAgentHost: defineEnglishItem('Database Agent Host', 'Database Agent Hosts'),
    allocation: defineEnglishItem('Node Allocation', 'Node Allocations'),
    egg: defineEnglishItem('Egg', 'Eggs'),
    instance: defineEnglishItem('Instance', 'Instances'),
    shortcut: defineEnglishItem('Shortcut', 'Shortcuts'),
    line: defineEnglishItem('Line', 'Lines'),
    header: defineEnglishItem('Header', 'Headers'),
    backup: defineEnglishItem('Backup', 'Backups'),
    row: defineEnglishItem('Row', 'Rows'),
    change: defineEnglishItem('Change', 'Changes'),
    session: defineEnglishItem('Session', 'Sessions'),
    serverAllocation: defineEnglishItem('Allocation', 'Allocations'),
    database: defineEnglishItem('Database', 'Databases'),
    databaseInstance: defineEnglishItem('Managed Database', 'Managed Databases'),
    schedule: defineEnglishItem('Schedule', 'Schedules'),
    subuser: defineEnglishItem('Subuser', 'Subusers'),
    mount: defineEnglishItem('Mount', 'Mounts'),
    device: defineEnglishItem('Device', 'Devices'),
    apiKey: defineEnglishItem('API Key', 'API Keys'),
    oauthLink: defineEnglishItem('Linked Account', 'Linked Accounts'),
    commandSnippet: defineEnglishItem('Command Snippet', 'Command Snippets'),
    // plugged.host: counts on plugged.host's pages (sidebar balance, subdomains, FiveM)
    token: defineEnglishItem('token', 'tokens'),
    credit: defineEnglishItem('credit', 'credits'),
    player: defineEnglishItem('player', 'players'),
    build: defineEnglishItem('build', 'builds'),
    friend: defineEnglishItem('friend', 'friends'), // plugged.host: referrals
    hour: defineEnglishItem('hour', 'hours'), // plugged.host: the waiting room's day pass
  },
  translations: {
    common: {
      ultra: 'Ultra',
      loading: 'Loading…',
      button: {
        create: 'Create',
        add: 'Add',
        retry: 'Retry',
        addDefaultPort: 'Add :{port}',
        save: 'Save',
        saveAndStay: 'Save & Stay',
        edit: 'Edit',
        duplicate: 'Duplicate',
        delete: 'Delete',
        remove: 'Remove',
        enable: 'Enable',
        disable: 'Disable',
        disableTwoFactor: 'Disable Two-Factor',
        verify: 'Verify',
        update: 'Update',
        upgrade: 'Upgrade',
        close: 'Close',
        copy: 'Copy',
        cancel: 'Cancel',
        continue: 'Continue',
        skip: 'Skip',
        okay: 'Okay',
        back: 'Back',
        next: 'Next',
        install: 'Install',
        selectAll: 'Select All',
        deselectAll: 'Deselect All',
        restore: 'Restore',
        discard: 'Discard',
        download: 'Download',
        downloadAs: 'Download as {format}',
        export: 'Export',
        exportAs: 'Export as {format}',
        recreate: 'Recreate',
        move: 'Move',
        transfer: 'Transfer',
        reattach: 'Reattach',
        reassign: 'Reassign',
        detach: 'Detach',
        send: 'Send',
        reset: 'Reset',
        view: 'View',
        import: 'Import',
        details: 'Details',
        loadLogs: 'Load Logs',
        sendTestEmail: 'Send Test Email',
        test: 'Test',
        setPrimary: 'Set Primary',
        unsetPrimary: 'Unset Primary',
        leavePage: 'Leave Page',
        viewDocumentation: 'View Documentation',
        undo: 'Undo',
        clearUserFilter: 'Clear User Filter',
        deleteFailedBackups: 'Delete {count} Failed',
      },
      alert: {
        error: 'Error',
        warning: 'Warning',
        success: 'Success',
        clockOffset:
          'Your system clock is out of sync with the server by more than 5 seconds. This may cause issues with passkey authentication and two-factor authentication. Please sync your clock if issues arise. Current offset: {offset} second(s).',
        passwordAuthUnavailable:
          'Your password will not work for this connection. Use an SSH key instead, you can add one on the SSH Keys page of your account.',
      },
      divider: {
        or: 'OR',
      },
      input: {
        search: 'Search...',
      },
      elements: {
        jsonInput: {
          enum: {
            type: {
              string: 'String',
              number: 'Number',
              boolean: 'Boolean',
              object: 'Object',
              array: 'Array',
              null: 'Null',
            },
          },
          textMode: 'Text',
          jsonMode: 'JSON',
          invalidJson: 'Invalid JSON',
        },
        tagsInput: {
          copyAll: 'Copy All',
          pasteReplace: 'Paste (Replace)',
        },
        serverFileInput: {
          notFound: 'No file with this name exists yet.',
          isDirectory: 'This is a directory, not a file.',
        },
        nodeAllocationIpInput: {
          anyAddress: 'All Addresses',
          nodeInterfaces: 'Node Interfaces',
          inUse: 'In Use',
        },
        ignoredFilesInput: {
          onePatternPerLine: 'One pattern per line.',
          countMatches: 'Count Matches',
          matches: '{count} matched',
          noMatches: 'No matches',
          exception: 'Exception',
          invalid: 'Invalid pattern',
          unavailable: 'Count unavailable',
          tooManyPatterns: 'Matching is not counted automatically for more than {max} patterns.',
          unanchoredException:
            '`{pattern}` matches at any depth, use `{anchored}` to only match it in the root directory.',
        },
        cronInput: {
          segments: {
            second: 'Second',
            minute: 'Minute',
            hour: 'Hour',
            day: 'Day',
            month: 'Month',
            weekday: 'Weekday',
          },
          nextRun: 'Next run is {timestamp}.',
        },
        iconInput: {
          defaultIcon: 'Default icon',
          searchPlaceholder: 'Search icons…',
          noResults: 'No icons match your search.',
          moreResults: 'Showing the first {count} matches, refine your search to see more.',
          button: {
            reset: 'Use Default Icon',
          },
        },
        trashRetention: {
          days: 'days',
        },
        trashSettings: {
          custom: 'Use custom trash settings for this server',
          default: 'Panel default: {summary}',
          summary: {
            disabled: 'Disabled',
            withThreshold: '{retention}, cleared at {threshold}% disk usage',
          },
          retention: 'Retention',
          retentionDescription: 'How long deleted files stay in the trash. Set to 0 to disable the trash.',
          usageThreshold: 'Clear at Disk Usage',
          usageThresholdDescription:
            'Clear the oldest trash entries once disk usage reaches this percentage of the limit. Set to 0 to only clear the trash when a write would exceed the limit.',
        },
        backupRetention: {
          title: 'Retention',
          disabled: 'No retention rules',
          description:
            'Keep a successful backup when any rule selects it: the latest count, all backups within the recent number of days, or the newest backup in each daily, weekly, monthly or yearly period containing backups. Periods use UTC; weeks start on Monday. Missed periods do not consume the count. Leave a rule empty or set it to 0 to disable it. With all rules disabled, successful backups are kept.',
          sourcesDescription:
            'Retention is evaluated separately for server files and each database. Locked backups are protected. Retention does not schedule backups.',
          capacityDescription:
            'At the server backup limit, backups your rules no longer keep are removed to make room. Scheduled backups additionally evict the oldest unlocked backup; manual backups are refused instead.',
          failedDescription: 'Unlocked failed backups are cleaned up after 24 hours, grouped or not.',
          count: 'Keep latest',
          days: 'Keep all within days',
          daily: 'Keep daily',
          weekly: 'Keep weekly',
          monthly: 'Keep monthly',
          yearly: 'Keep yearly',
          ruleSummary: '{rule}: {count}',
          status: {
            locked: 'Locked',
            indefinite: 'Kept indefinitely',
            expired: 'Pending removal',
            failed: 'Cleanup',
            keptBy: 'Kept by: {rules}.',
            forecastDescription: 'Deletion time is an estimate based on the backup schedule.',
            lockedDescription: 'Locked backups are never removed by retention.',
            indefiniteDescription: 'No retention rules apply.',
            expiredDescription: 'No rule keeps this backup any more. It goes on the next retention run.',
            failedDescription: 'Failed backups are removed after 24 hours.',
            expires: 'Deleted {timestamp}',
            expiresUnknown: 'No deletion forecast',
          },
        },
      },
      modal: {
        duplicate: {
          title: 'Duplicate {resource}',
        },
        unsavedChanges: {
          title: 'Unsaved Changes',
          content:
            'You have unsaved changes. Are you sure you want to leave this page? If you leave, your changes will be lost.',
        },
        delete: {
          content: 'Are you sure you want to delete **{name}**?',
        },
        deleteFailedBackups: {
          title: 'Confirm Failed Backup Deletion',
          content:
            'Are you sure you want to delete `{count}` failed backups? Locked backups and backups whose configuration is in maintenance are kept. Deletion runs in the background and may take a while to finish.',
          alert: {
            forceWarning:
              'Force deletion removes these backups even if their configuration is missing or the remote storage cannot be reached. The backup files themselves may not be fully cleaned up, leaving orphaned data behind.',
          },
        },
      },
      toast: {
        duplicated: '{resource} duplicated.',
        failedBackupDeletionStarted: 'Deleting {count} failed backups in the background.',
        requestBlockedByExtension: 'This request was blocked by an extension.',
      },
      settingScope: {
        account: 'Sync With Account',
        device: 'Only This Device',
        useAccountValue: 'Use the Account Value',
        saveToAccount: 'Save This Value to My Account',
        stateAccount: 'Account',
        stateDevice: 'This Device',
        tooltip: {
          account: 'This setting is synced with your account.',
          device: 'This setting is overridden on this device only.',
        },
        toast: {
          saved: 'Setting saved to your account.',
          saveFailed: 'Failed to save this setting to your account.',
        },
      },
      tooltip: {
        resetToDefault: 'Reset to default',
        edit: 'Edit',
        delete: 'Delete',
        remove: 'Remove',
        primary: 'Primary',
        backupOnDifferentNode:
          'This backup is on a different node than the server. It is not viewable from the Client API.',
      },
      form: {
        force: 'Do you want to execute this deletion forcefully?',
        name: 'Name',
        icon: 'Icon',
        newName: 'New Name',
        description: 'Description',
        author: 'Author',
        type: 'Type',
        password: 'Password',
        host: 'Host',
        username: 'Username',
        usernameOrEmail: 'Username/Email',
        server: 'Server',
        servers: 'Servers',
        url: 'URL',
        email: 'Email',
        path: 'Path',
        port: 'Port',
        provider: 'Provider',
        command: 'Command',
        fromAddress: 'From Address',
        fromName: 'From Name',
        siteKey: 'Site Key',
        secretKey: 'Secret Key',
        apiKey: 'API Key',
        accessKey: 'Access Key',
        bucket: 'Bucket',
        region: 'Region',
        endpoint: 'Endpoint',
        publicUrl: 'Public URL',
        firstName: 'First Name',
        lastName: 'Last Name',
        language: 'Language',
        identifier: 'Identifier',
        enabled: 'Enabled',
        disabled: 'Disabled',
        title: 'Title',
        content: 'Content',
        backupConfiguration: 'Backup Configuration',
        fileName: 'File Name',
        sftpPort: 'SFTP Port',
        sftpHost: 'SFTP Host',
        dockerImage: 'Docker Image',
        memory: 'Memory',
        disk: 'Disk',
        serverName: 'Server Name',
        startupCommand: 'Startup Command',
        archiveName: 'Archive Name',
        archiveFormat: 'Archive Format',
        compressionLevel: 'Compression Level',
        multiplexChannels: 'Multiplex Channels',
        multiplexChannelsDescription:
          'Add additional HTTP connections (and therefore also threads) for transferring split archives, total streams is 1 + multiplex channels.',
        deleteSourceBackups: 'Delete source backups',
        deleteSourceBackupsDescription: 'Deletes the transferred backups on the source node once transfer finishes.',
        node: 'Node',
        location: 'Location',
        primaryAllocation: 'Primary Allocation',
        additionalAllocations: 'Additional Allocations',
        externalId: 'External ID',
        mount: 'Mount',
        device: 'Device',
        nest: 'Nest',
        nestCreateHint: "Can't find one? Create a new nest",
        lines: 'Lines',
        databaseHost: 'Database Host',
        databaseAgentHost: 'Database Agent Host',
        databaseInstance: 'Database Instance',
        timezone: 'Timezone',
        timezoneSystem: 'System',
        protocol: 'Protocol',
        powerAction: 'Power Action',
        destination: 'Destination',
        destinationDirectory: 'Destination Directory',
        directoryName: 'Directory Name',
        symlinkName: 'Symlink Name',
        symlinkTarget: 'Symlink Target',
        locked: 'Locked',
        portRanges: 'Port Ranges',
        portRangesPlaceholder: 'Port Ranges (eg. 3000-4000)',
        currentPassword: 'Current Password',
        confirmPassword: 'Confirm Password',
        passwordRequired: 'Password is required',
        authenticationCode: 'Authentication Code',
        restoreStartup: 'Restore the startup command, image, and variables from this backup.',
        lineContains: 'Line Contains',
        filePath: 'File Path',
        envVariable: 'Environment Variable',
        value: 'Value',
        eggs: 'Eggs',
        ignoredFiles: 'Ignored Files',
        previewIgnoredFiles: 'Preview ignored files',
        yourControlPanelPassword: 'Your Control Panel Password',
        deploymentEnabled: 'Deployment Enabled',
        maintenanceEnabled: 'Maintenance Enabled',
        source: 'Source',
        target: 'Target',
        replaceWith: 'Replace With',
        caseInsensitive: 'Case Insensitive',
        truncateDirectory:
          'Do you want to delete all files of this server before performing this action? This cannot be undone.',
        rule: {
          invalidCharacters: 'Contains characters that are not allowed here.',
          username: '3 to 15 characters, letters, digits and underscores only.',
          databaseName: 'Up to 31 characters, letters, digits and underscores only.',
          databaseInstanceIdentifier: '2 to 23 characters, letters and digits only.',
          captchaSiteKey: 'Letters, digits, dashes and underscores only.',
          variableName: 'Starts with a lowercase letter, then up to 63 lowercase letters, digits or underscores.',
          hexColor: 'A hex color such as #1c7ed6.',
          devicePermissions: 'Any combination of r (read), w (write) and m (mknod).',
        },
      },
      table: {
        selectRow: 'Select row',
        pagination: {
          results: 'Showing {start} to {end} of {total} results.',
          perPage: '{count} / page',
          perPageLabel: 'Results per page',
        },
        empty: {
          title: 'No items found',
          description: 'Try a different search, or check back once something has been added.',
        },
        columns: {
          id: 'ID',
          name: 'Name',
          author: 'Author',
          type: 'Type',
          title: 'Title',
          enabled: 'Enabled',
          description: 'Description',
          username: 'Username',
          size: 'Size',
          lastUsed: 'Last Used',
          created: 'Created',
          updated: 'Updated',
          actor: 'Actor',
          event: 'Event',
          ip: 'IP',
          when: 'When',
          command: 'Command',
          location: 'Location',
          node: 'Node',
          owner: 'Owner',
          added: 'Added',
          backupConfiguration: 'Backup Configuration',
          status: 'Status',
          allocation: 'Allocation',
          notes: 'Notes',
          source: 'Source',
          target: 'Target',
          checksum: 'Checksum',
          files: 'Files',
          server: 'Server',
          address: 'Address',
          eggs: 'Eggs',
          template: 'Template',
          version: 'Version',
          host: 'Host',
        },
      },
      bulkActions: {
        success: 'Successfully {action} {items}.',
        partial: 'Successfully {action} {successfulItems}. {failedItems} failed.',
        successWithSkipped: 'Successfully {action} {items}. {skippedItems} skipped.',
        nothingToDo: 'Nothing in the selection can be changed by that action.',
        verb: {
          deleted: 'deleted',
          removed: 'removed',
          triggered: 'triggered',
          locked: 'locked',
          unlocked: 'unlocked',
          moved: 'moved',
          enabled: 'enabled',
          disabled: 'disabled',
          attached: 'attached',
          detached: 'detached',
          started: 'started',
          stopped: 'stopped',
          restarted: 'restarted',
          killed: 'killed',
        },
      },
      tabs: {
        general: 'General',
      },
      stat: {
        cpu: 'CPU',
        cpuWithBurst: '{base} + {burst} burst',
        cpuLoad: 'CPU Load',
        memoryUsage: 'Memory Usage',
        memoryLoad: 'Memory Load',
        diskUsage: 'Disk Usage',
        network: 'Network',
        inbound: 'Inbound',
        outbound: 'Outbound',
        uptime: 'Uptime',
        resources: 'Resources',
        limit: 'Limit {limit}',
      },
      badge: {
        active: 'Active',
        inactive: 'Inactive',
        enabled: 'Enabled',
        disabled: 'Disabled',
        successful: 'Successful',
        failed: 'Failed',
        installed: 'Installed',
        updateAvailable: 'Update Available',
        systemBackup: 'System',
        restarting: 'Restarting',
      },
      label: {
        noSubdirectories: 'No subdirectories',
        page: 'Page {page}',
        emptyDirectory: 'This directory is empty',
        ignored: 'Ignored',
        partiallyIgnored: 'Partially ignored',
        showingFirstEntries: 'Showing the first {count} entries',
      },
      databaseAgentHost: {
        deployment: {
          available: 'Deployment Enabled',
          nearlyFull: 'Nearly Full',
          full: 'No Capacity',
          disabled: 'Deployment Disabled',
          maintenance: 'Under Maintenance',
          typesDisabled: 'No Types Enabled',
          memoryUsage: 'Memory: {used} / {limit}',
          memoryUsageUnlimited: 'Memory: {used} used, no host limit',
          diskUsage: 'Disk: {used} / {limit}',
          diskUsageUnlimited: 'Disk: {used} used, no host limit',
        },
      },
      node: {
        deployment: {
          available: 'Deployment Enabled',
          nearlyFull: 'Nearly Full',
          full: 'No Capacity',
          disabled: 'Deployment Disabled',
          maintenance: 'Under Maintenance',
          memoryUsage: 'Memory: {used} / {limit}',
          memoryUsageUnlimited: 'Memory: {used} used, no node limit',
          diskUsage: 'Disk: {used} / {limit}',
          diskUsageUnlimited: 'Disk: {used} used, no node limit',
        },
        allowedSources: {
          checking: 'Checking Node',
          notAllowed: 'Not Allowed on Node',
          mountNotAllowed:
            "The node's `allowed_mounts` does not cover this mount's source, so wings skips it when starting the server.",
          deviceNotAllowed:
            "The node's `allowed_devices` does not cover this device's source (or its permissions are invalid), so wings skips it when starting the server.",
        },
      },
      server: {
        noAllocation: 'No Allocation',
        state: {
          suspended: 'Suspended',
          transferring: 'Server is being transferred',
          nodeMaintenance: 'Node is under Maintenance',
          restoringBackup: 'Restoring Backup',
          installing: 'Installing',
          installFailed: 'Install Failed',
          backupRestoreFailed: 'Backup Restore Failed',
          resourcesUnavailable: 'Resource Usage Unavailable',
          // plugged.host
          parking: 'Being Parked',
          parked: 'Parked',
          restoring: 'Being Restored',
        },
      },
      enum: {
        userToastPosition: {
          topLeft: 'Top Left',
          topCenter: 'Top Center',
          topRight: 'Top Right',
          bottomLeft: 'Bottom Left',
          bottomCenter: 'Bottom Center',
          bottomRight: 'Bottom Right',
        },
        serverState: {
          unknown: 'Unknown',
          offline: 'Offline',
          running: 'Running',
          starting: 'Starting',
          stopping: 'Stopping',
        },
        serverPowerAction: {
          start: 'Start',
          stop: 'Stop',
          restart: 'Restart',
          kill: 'Kill',
        },
        serverBackupStatus: {
          starting: 'Starting',
          finished: 'Finished',
          failed: 'Failed',
        },
        backupRetentionRule: {
          count: 'Latest',
          days: 'Recent',
          daily: 'Daily',
          weekly: 'Weekly',
          monthly: 'Monthly',
          yearly: 'Yearly',
        },
        serverBackupKind: {
          server: 'Server',
          databaseInstance: 'Database',
        },
        serverFirewallRuleAction: {
          allow: 'Allow',
          deny: 'Deny',
        },
        connectionStatus: {
          connected: 'Connected',
          connecting: 'Connecting...',
          offline: 'Offline',
        },
        serverAutoStartBehavior: {
          always: 'Always',
          unlessStopped: 'Unless Stopped',
          never: 'Never',
        },
        bulkActionServerAction: {
          started: 'Started',
          stopped: 'Stopped',
          restarted: 'Restarted',
          killed: 'Killed',
          suspended: 'Suspended',
          unsuspended: 'Unsuspended',
          clearedState: 'Cleared the state of',
          deleted: 'Deleted',
        },
        compressionLevel: {
          bestSpeed: 'Best Speed',
          goodSpeed: 'Good Speed',
          goodCompression: 'Good Compression',
          bestCompression: 'Best Compression',
        },
        // plugged.host: an account's standing (docs/features/standing.md)
        accountStanding: {
          good: 'Good',
          warning: 'Warning',
          limited: 'Limited',
          veryLimited: 'Very Limited',
          suspended: 'Suspended',
        },
      },
      unit: {
        bytes: {
          bytes: 'B',
          kibibytes: 'KiB',
          mebibytes: 'MiB',
          gibibytes: 'GiB',
          tebibytes: 'TiB',
          pebibytes: 'PiB',
        },
        rate: {
          kilobits: 'Kbps',
          megabits: 'Mbps',
          gigabits: 'Gbps',
        },
      },
      unlimited: 'Unlimited',
      readOnly: 'Read Only',
      na: 'N/A',
      never: 'Never',
      none: 'None',
      unknown: 'Unknown',
      yes: 'Yes',
      no: 'No',
      web: 'Web',
      api: 'API',
      default: 'Default',
      custom: 'Custom',
      system: 'System',
      schedule: 'Schedule',
      impersonatedBy: 'Impersonated by {username}',
    },
    elements: {
      lockedConfigPaths: {
        notice:
          'These settings can only be changed in the configuration file on the machine itself. The panel ignores edits to them:',
        toast: {
          ignored:
            'Configuration applied, except for these settings, which can only be changed in the configuration file on the machine itself: {paths}',
        },
      },
      // plugged.host
      economyTransactions: {
        empty: 'Nothing yet.',
        balanceAfter: 'balance {balance}', // plugged.host: as switched.cloud's history rows
        earnedWith: 'Earned with {provider}',
        detail: '{type}: {detail}',
        columns: {
          what: 'What',
          amount: 'Amount',
          balance: 'Balance',
          when: 'When',
        },
        type: {
          starting: 'Starting balance',
          daily: 'Daily tokens',
          store: 'Resource Store',
          plus: 'Membership',
          plusplus: 'Membership',
          admin: 'Changed by an admin',
          earn: 'Earned',
          earnReversal: 'Reversed', // plugged.host: a survey the provider took back
          limbo: 'Server restored',
          limboRefund: 'Restore refunded',
          subdomain: 'Subdomain',
          subdomainRefund: 'Subdomain refunded',
          discordInvite: 'Discord invites',
          discordInviteClawback: 'Invite taken back',
          discordInviteDebt: 'Owed invite credits',
          discordBoost: 'Discord boost',
          // plugged.host: the partner program's monthly credits (docs/features/partners.md)
          partner: 'Partner program',
          // plugged.host: docs/features/server-upgrades.md
          serverUpgrade: 'Server upgrade',
          // plugged.host: a membership bought for someone else, and one received
          membershipGift: 'Gift',
          membershipGiftReceived: 'Gift received',
          // plugged.host: the Tokens page's streak, first-week tasks and referrals
          streak: 'Daily streak',
          starter: 'Getting started',
          referral: 'Referral',
          // plugged.host: docs/features/promos.md, ads.md#day-pass, neo.md
          dayPass: 'Day pass',
          badge: 'Profile badge',
          neoExtra: 'More neo usage',
        },
      },
      chartLegend: {
        hide: 'Hide {series}',
        show: 'Show {series}',
      },
      dragAndDrop: {
        item: {
          labelled: '{label} (position {position})',
          unlabelled: 'item at position {position}',
        },
        announcement: {
          pickedUp: 'Picked up {item}.',
          movedOver: '{item} was moved over {target}.',
          leftTarget: '{item} is no longer over a drop target.',
          droppedOn: '{item} was dropped on {target}.',
          dropped: '{item} was dropped.',
          cancelled: 'Dragging {item} was cancelled.',
        },
      },
      routeOrderEditor: {
        title: 'Route Configuration',
        label: {
          route: 'Route',
          divider: 'Divider',
          redirect: 'Redirect',
        },
        empty: 'No routes configured. Add routes, dividers, or redirects below.',
        missingRoutes:
          'The following pages are missing from this route configuration and will be unavailable to users: {routes}.',
        unnamed: '(unnamed)',
        dividerPlaceholder: 'Divider label (optional)',
        redirectNamePlaceholder: 'Redirect name',
        destinationPlaceholder: 'Destination URL (e.g. https://...)',
        selectRoutePlaceholder: 'Select a route…',
        button: {
          addDivider: 'Add Divider',
          addRedirect: 'Add Redirect',
        },
      },
      assetReloadNotice: {
        title: 'Updating to the latest version',
        reloading: 'A new version of the panel is available. Reloading...',
        offline: 'A new version of the panel is available. Reloading once your connection is back...',
        stalled: 'A new version of the panel is available. Reload the page to continue.',
        button: {
          reloadNow: 'Reload Now',
        },
      },
      errorBoundary: {
        message:
          'An unexpected error occurred while rendering this page. Try refreshing. If the problem persists, contact your system administrator.',
        refresh: 'Refresh Page',
        hideDetails: 'Hide Details',
        showDetails: 'Show Details',
        errorMessage: 'Error Message:',
        stackTrace: 'Stack Trace:',
        componentStack: 'Component Stack:',
      },
      copyOnClick: {
        toast: {
          copied: 'Copied to clipboard.',
          failed: 'Failed to copy to clipboard.',
          copyManual: 'Copy to clipboard: Ctrl+C or Command+C, Enter',
        },
      },
      pasteOnClick: {
        toast: {
          pasted: 'Pasted from clipboard.',
          failed: 'Failed to paste from clipboard.',
          pasteManual: 'Paste from clipboard: Ctrl+V or Command+V, Enter',
        },
      },
      estimatedTimeArrival: {
        tooltip: {
          estimating: 'Estimating completion time...',
          estimated: 'Estimated completion time: {time}',
        },
        calculating: 'ETA: Calculating...',
        calculated: 'ETA: {time}',
      },
      container: {
        alert: {
          impersonating:
            'You are currently impersonating a user. Please be aware that your actions may affect the impersonated user\'s account. To exit impersonation mode, click the "Stop Impersonating" button in the bottom left corner.',
        },
        announcement: {
          readMore: 'Read more',
          dismiss: 'Dismiss',
          viewThread: 'View thread',
        },
        connectedTo: 'Connected to {name}',
      },
      sidebar: {
        button: {
          logout: 'Logout',
          stopImpersonating: 'Stop Impersonating',
          openInVirtualWindow: 'Open in Virtual Window',
          openInPopup: 'Open in Popup',
          openInNewTab: 'Open in New Tab',
          theme: 'Theme',
          themeAuto: 'Auto',
          themeDark: 'Dark',
          themeLight: 'Light',
          redactAddresses: 'Hide Addresses',
          resetDeviceOverrides: 'Reset Device Overrides ({count})',
          review: 'Review {app} on {site}', // plugged.host: docs/features/reviews.md
          openMenu: 'Open Menu',
        },
        // plugged.host: the account's own page in the Account group (Pelican's "Profile Settings")
        profileSettings: 'Profile settings', // plugged.host: sentence case like Account settings
        // plugged.host v3.1: the short sidebar
        more: 'More',
        accountSettings: 'Account settings',
        accountsHub: 'Accounts panel', // plugged.host: sentence case, as switched.cloud's
        downloadApp: 'Download app', // plugged.host: docs/features/app.md
        modal: {
          logout: {
            title: 'Logout',
            content: 'Are you sure you want to log out?',
          },
        },
        // plugged.host: the usage card and balances (elements/navigation/SidebarBalance.tsx)
        balance: {
          cpu: 'CPU',
          memory: 'RAM',
          disk: 'Disk',
          openStore: 'Get more in the Resource Store',
          openTokens: 'Open the Tokens page',
          // plugged.host: tokens toward the cheapest membership the account does not have
          goal: '{tokens} / {cost} to {name}',
          goalReady: 'Enough for {name}',
          openMembership: 'Open the Membership page',
          // plugged.host: the daily streak waits to be claimed
          streak: 'Today’s streak tokens are waiting',
          // plugged.host: the account's Funds on Zaleris (real money), shown once there are any
          funds: '{amount} Funds',
          // plugged.host: the central service's plan (docs/features/central-plans.md)
          plan: '{name} plan',
        },
      },
      // plugged.host: the notification inbox, the Pelican panel's bell (elements/notifications,
      // docs/features/notifications.md); a notification's text is `kinds.<kind>`, drawn from its data
      notifications: {
        title: 'Notifications',
        open: 'Notifications, {count} unread',
        unreadLabel: 'Unread notification',
        markAllRead: 'Mark all as read',
        clear: 'Clear',
        markRead: 'Mark as read',
        delete: 'Delete notification',
        openServer: 'Open server',
        viewBackups: 'View backups',
        // plugged.host: a notification about the account, not a server (memberships, panel access)
        renew: 'Renew',
        viewMembership: 'View membership',
        viewBilling: 'View billing', // plugged.host: a paid server's month (docs/features/dedicated.md)
        showMore: 'Show more',
        empty: 'No notifications',
        emptyHint: 'Please check again later.',
        unknown: 'Notification',
        address: 'New address: {address}',
        reason: 'Reason: {reason}',
        kinds: {
          transferCompleted: {
            title: 'Server moved',
            body: '{server} is now in {location}.',
            bodyAnywhere: '{server} is now on another node.',
          },
          transferFailed: {
            title: 'Move failed',
            body: '{server} could not be moved to {location}. It is still where it was, with all its files.',
            bodyAnywhere: '{server} could not be moved. It is still where it was, with all its files.',
          },
          allowanceCut: {
            title: 'Your servers have fewer resources now',
            body: "Your account's resources went down and your servers used more than it has now, so the difference came off them evenly: {servers}.",
            cpu: '−{amount}% CPU',
            memory: '−{amount} RAM',
            disk: '−{amount} disk',
          },
          membershipEnded: {
            title: '{membership} has ended',
            body: "Servers on locations it opened are moving to another location: {servers}. Follow it on each server's Transfer page.",
          },
          // plugged.host: docs/features/economy.md#ends-soon-notices
          membershipEndsSoon: {
            title: '{membership} ends soon',
            body: 'It ends on {date}.',
            renews: 'It renews by itself for {cost}.',
            renewsShort: 'It is set to renew by itself, but your balance does not cover the {cost} yet.',
            notRenewing: 'It does not renew by itself. Renewing costs {cost}, and your balance covers it.',
            notRenewingShort: 'It does not renew by itself. Renewing costs {cost}.',
          },
          membershipRenewFailed: {
            title: 'Couldn’t renew {membership}',
            body: '{amount} more needed.',
          },
          membershipGifted: {
            title: '{from} gave you {membership}',
            body: '{days} days of {membership}, added to the time you have.',
            until: 'It now runs until {date}.',
          },
          panelAccessEndsSoon: {
            title: 'Panel access ends soon',
            body: 'Your paid panel access ends on {date}.',
            covered: 'Your balance covers the next {cost}.',
            short: 'Paying again costs {cost}.',
          },
          // plugged.host: a paid server's month (docs/features/dedicated.md)
          paidServerEndsSoon: {
            title: 'Paid server renews soon',
            body: '{server} renews soon: on {date} it renews for {price}, your Funds are {funds}. Add Funds before then.',
            endsTitle: 'Paid server ends soon',
            ends: '{server} ends on {date}.',
          },
          paidServerRenewed: {
            title: '{server} renewed',
            body: '{price} was taken from your Funds. Paid until {date}.',
          },
          paidServerUnpaid: {
            title: '{server} is not paid',
            body: '{server} is stopped until it is paid, and deleted on {date}. Add Funds and it comes back by itself.',
            bodyEnded:
              '{server} ended because its renewal is off. It is stopped, and deleted on {date} unless you turn renewal back on.',
          },
          failoverDone: {
            title: 'Server recovered',
            body: "{server}'s node went offline, so it was restored onto a healthy node from its latest backup. Start it whenever you are ready.",
            drillTitle: 'Server moved to another node',
            drillBody:
              '{server} was restored onto another node from its latest backup in a recovery check. Start it whenever you are ready.',
            backup: 'Files are as they were at {time}.',
          },
          failoverFailed: {
            title: 'Server node issue',
            body: "{server}'s node went offline and restoring it onto a healthy node did not complete. Please contact support if your server stays unavailable.",
          },
          modpackInstalled: {
            title: 'Modpack installed',
            body: '{name} is installed on {server} and {count} files were downloaded. Start it and watch the console.',
            skipped: 'Some files could not be downloaded and need adding by hand.',
          },
          modpackFailed: {
            title: 'Modpack installation failed',
            body: '{name} could not be installed on {server}. Check the console and the file list before starting the server.',
          },
          frameworkInstalled: {
            title: '{recipe} is installed on {server}',
            body: 'It is in {folder}, and the server is starting on it.',
          },
          frameworkFailed: {
            title: 'Installing {recipe} on {server} failed',
          },
          worldImported: {
            title: 'World imported',
            body: 'The uploaded world is now the world of {server}.',
            kept: 'The previous world was kept as {world}.',
          },
          worldImportFailed: {
            title: 'The world could not be imported',
            body: 'The uploaded world could not be loaded on {server}.',
          },
          serverInstalled: {
            title: 'Server installation completed',
            body: '{server} is installed and can be started.',
          },
          serverInstallFailed: {
            title: 'Server installation failed',
            body: '{server} could not be installed. Open the server to install it again.',
          },
          subuserAdded: {
            title: 'Added to server',
            body: 'You have been added as a subuser to {server}.',
          },
          subuserRemoved: {
            title: 'Removed from server',
            body: 'You have been removed as a subuser from {server}.',
          },
          backupCompleted: {
            title: 'Backup completed',
            body: 'The backup {name} of {server} is ready.',
          },
          backupFailed: {
            title: 'Backup failed',
            body: 'The backup {name} of {server} could not be made.',
          },
          // plugged.host: the partner program (docs/features/partners.md)
          partnerApproved: {
            title: 'Partnership approved',
            body: '{guild} is now a partner and earns {credits} credits a month. The first month is paid.',
          },
          partnerRejected: {
            title: 'Partner application not accepted',
            body: '{guild} was not accepted as a partner.',
          },
          partnerRevoked: {
            title: 'Partnership ended',
            body: 'The partnership of {guild} has ended and its monthly payments have stopped.',
          },
          partnerPaid: {
            title: 'Partner credits received',
            body: '{credits} credits for {guild} this month.',
          },
          // plugged.host: docs/features/referrals.md
          referralPaid: {
            title: 'Referral reward',
            body: 'Your friend {username} earned their first {threshold}: +{amount}',
          },
          partnerCheckFailed: {
            title: 'Partner check failed',
            body: '{guild} no longer meets the partner requirements, so this month’s payment is on hold. Fix it by {until} or the partnership is suspended. The Partners page shows what is wrong.',
          },
          partnerSuspended: {
            title: 'Partnership suspended',
            body: '{guild} still does not meet the partner requirements, so the partnership is suspended. Fix it, then use Check again on the Partners page.',
          },
          partnerPaused: {
            title: 'Partner payments paused',
            body: 'An administrator paused the monthly payments for {guild}.',
          },
          partnerResumed: {
            title: 'Partner payments resumed',
            body: 'The monthly payments for {guild} are back on.',
          },
          partnerCreditsChanged: {
            title: 'Partner credits changed',
            body: '{guild} now earns {credits} credits a month.',
          },
          // plugged.host: support tickets (docs/features/tickets.md)
          ticketReply: {
            title: 'Support replied: {subject}',
            body: 'A member of the team answered your ticket. Open Account › Support to read it.',
          },
          ticketEscalated: {
            title: 'Your ticket was escalated: {subject}',
            body: 'neo handed your ticket to a person. They will reply in the panel.',
          },
          // plugged.host: docs/features/server-upgrades.md
          upgradeEnding: {
            title: '{upgrade} ends soon',
            body: '{upgrade} on {server} ends on {time}.',
            renew: "Add time to it for {price} on the server's Settings page.",
            action: 'Add time',
          },
          serverIdleStopped: {
            title: 'Server stopped while idle',
            body: '{server} was stopped because nobody used it for {hours} hours.',
            park: 'Unless someone uses it, it is hibernated in about {hours} hours: backed up and removed from its node until it is restored.',
            parkInPlace:
              'Unless someone uses it, it is hibernated in about {hours} hours: it stays on its node with all its files, but is locked until it is restored.',
            keepAwake: 'Keep it awake for {days} days · {price}.',
            action: 'Keep it awake',
          },
          admin: {
            transferFailed: {
              title: 'Move failed: {server}',
              body: 'The move of {server} to {location} gave up. The server stayed on its old node.',
              bodyAnywhere: 'The move of {server} gave up. The server stayed on its old node.',
            },
            // plugged.host: the partner program (docs/features/partners.md)
            partnerApplication: {
              title: 'Partner application: {guild}',
              body: '{user} applied to make {guild} a partner.',
            },
            partnerSuspended: {
              title: 'Partnership suspended: {guild}',
              body: '{guild} failed its monthly check past the grace period and was suspended.',
            },
            // plugged.host: support tickets and the suggestions board
            ticketCreated: {
              title: 'New ticket: {subject}',
              body: '{user} opened a {category} ticket.',
            },
            ticketEscalated: {
              title: 'Ticket escalated: {subject}',
              body: '{user} needs a person: {reason}',
            },
            ticketReply: {
              title: 'Ticket reply: {subject}',
              body: 'The person replied to their ticket.',
            },
            suggestionCreated: {
              title: 'New idea: {title}',
              body: '{user} posted an idea.',
            },
          },
        },
      },
      // plugged.host: docs/features/welcome-tour.md, in the Pelican panel's words
      welcomeTour: {
        progress: 'Step {step} of {total}',
        acknowledge: 'Show me around',
        next: 'Next',
        back: 'Back',
        skip: 'Skip tour',
        notNow: 'Not now',
        finish: 'Finish',
        openServer: 'Show me {name}',
        createServer: 'Create my first server',
        replay: 'Replay Welcome Tour',
        panel: {
          welcome: {
            heading: 'Welcome to {app}',
            body: "This is your game server panel: everything you rent from us lives here. We'll light up each part of it and tell you what it does. It takes about a minute.",
          },
          navigation: {
            heading: 'The sidebar',
            body: 'Every page of your account is one click away here.',
            bullets: {
              home: '{label} — your servers. You are on it now.',
              store: '{label} — more CPU, memory and disk for your credits.',
              plus: '{label} — better locations and priority in the start queue.',
              tokens: '{label} — earn tokens and see where they went.',
              backups: '{label} — download a backup of any of your servers.',
              account: '{label} — your profile settings, keys, sessions and activity.',
            },
          },
          balance: {
            heading: 'Your usage and balance',
            body: 'The bars show how much of your plan your servers use together. Underneath are your tokens and credits.',
            bullets: {
              credits: 'Credits buy more resources in the Resource Store.',
              tokens: 'Tokens pay for {plus}; earn them on the Tokens page.',
              click: 'Click the bars or the credits to open the Resource Store, the tokens to open the Tokens page.',
            },
          },
          account: {
            heading: 'Your account',
            body: 'Your name opens the account menu: your profile, signing out, and this tour if you want to see it again.',
          },
          create: {
            heading: 'Create server',
            body: 'This makes a new server. Pick a game, a location and a size, and it is ready a minute later.',
          },
          servers: {
            heading: 'Your servers',
            body: "Every server you have is a card like this one. The bar on its left shows whether it is running, the numbers what it uses right now. Click a card to open that server — let's open {name} together.",
          },
          empty: {
            heading: 'Your servers',
            body: 'Your servers show up here, one card each, with whether they are running and what they use. You do not have one yet.',
          },
          createFirst: {
            heading: 'Create your first server',
            body: 'Start here: pick a game, a location and a size. The first time you open your new server, the tour shows you around inside it.',
          },
        },
        server: {
          console: {
            heading: 'The console',
            body: "Your server's live output: everything it prints shows up here as it happens. Type a command in the line underneath and press Enter to run it.",
          },
          power: {
            heading: 'Start, Restart, Stop',
            body: 'The power buttons for this server. Stop lets the game save and shut down cleanly; if it hangs while stopping, Stop turns into Kill.',
          },
          details: {
            heading: 'Name, status and address',
            body: 'The Address is what players type to join. Click it to copy it, then send it to your friends. CPU, memory and disk are live.',
          },
          setup: {
            heading: 'Finish the setup',
            body: 'This server still has its setup guide waiting: it picks the Minecraft version and software and gets the server ready to play on.',
          },
          sidebar: {
            heading: 'Everything about this server',
            body: 'While a server is open, the sidebar belongs to it.',
            bullets: {
              files: 'Files — upload, edit and delete anything on the server.',
              content: 'Plugins & Mods — install and update them from Modrinth, CurseForge and SpigotMC.',
              worlds: 'Worlds and Players — switch worlds, manage the whitelist, operators and bans.',
              gameSettings: 'Game Settings — the server.properties as a form.',
              backups: 'Backups — take one before you change something, restore it if something breaks.',
              more: 'The rest — the pages you need less often: subdomains, network ports, databases, schedules, users and the activity log.',
              moreMinecraft: 'The rest — the pages you need less often: subdomains, network ports, databases and more.',
            },
          },
          settings: {
            heading: 'Settings',
            body: 'One page for everything about this server: rename it, give it more memory, change the version it runs, or reinstall it.',
          },
          home: {
            heading: 'Back to your servers',
            body: 'The logo takes you back to your server list. That is the tour — replay it any time from the menu under your name.',
          },
        },
      },
      quickActions: {
        trigger: 'Quick actions...',
        placeholder: 'Search for actions and pages...',
        category: {
          navigation: 'Navigation',
          power: 'Power',
          account: 'Account',
          servers: 'Servers',
          users: 'Users',
          page: 'This Page',
          pageNavigation: 'Page Navigation',
          math: 'Calculator',
        },
        math: {
          calculating: 'Calculating...',
          unsolvable: 'This expression cannot be solved',
          copyResult: 'Copy result',
        },
        hint: {
          navigate: 'to navigate',
          select: 'to select',
          close: 'to close',
          calculate: 'to calculate',
          pages: 'for pages only',
          servers: 'for servers only',
          users: 'for users only',
        },
      },
      permissionSelector: {
        button: {
          copyPermissions: 'Copy Permissions',
          pastePermissions: 'Paste Permissions',
        },
        selectedPermissions: 'Selected Permissions ({count})',
        noPermissions: 'No permissions selected.',
      },
      selectInput: {
        noResults: 'No Results found.',
      },
      serverSelect: {
        showOtherUsersServers: "Show other user's servers",
      },
      allocationBar: {
        tooltip: {
          total: 'Change Total',
        },
        form: {
          total: 'Measure Against',
          customTotal: 'Custom Total',
        },
        total: {
          limit: 'Configured Limit',
          live: 'Live Capacity',
          aggregate: 'Allocated Total',
          custom: 'Custom',
        },
      },
      can: {
        tooltip: {
          cantSave: 'You do not have permission to save.',
          cantDelete: 'You do not have permission to delete.',
        },
      },
      resource: {
        tooltip: {
          created: '{resource} created.',
          updated: '{resource} updated.',
          deleted: '{resource} deleted.',
        },
      },
      formEngine: {
        advancedMode: 'Advanced mode',
      },
      activityInfoButton: {
        modal: {
          info: {
            title: 'Activity Details',
          },
        },
      },
      screenBlock: {
        permissionDenied: {
          title: 'Permission Denied',
          content: 'You do not have permission to access this page.',
        },
        notFound: {
          title: 'Not Found',
          content: 'The page you are looking for could not be found.',
        },
        suspended: {
          title: 'Account Suspended',
          content:
            'Your account has been suspended. You cannot make changes to your account. Please contact an administrator for more information.',
        },
        serverConflict: {
          title: 'Conflicting Server State',
          contentSuspended: 'This server is suspended and cannot be accessed.',
          suspension: {
            title: 'Server Suspended', // plugged.host: a suspension is not a conflicting state
            by: {
              manual: 'This server was suspended by an administrator on {date}.',
              abuse: 'This server was suspended by the automated abuse checks on {date}.',
              noprofit: "This server was suspended on {date} because its owner's Zaleris account was deleted.",
              unpaid: 'This paid server was suspended on {date} because its month could not be paid.', // plugged.host
              alt: "This server was suspended on {date} because its owner's Zaleris account was suspended by the anti-alt review.",
            },
            reasonTitle: 'Reason',
            deletionTitle: 'Deletion',
            deletesIn: 'This server will be deleted {time} ({date}), unless the suspension is lifted before then.',
            notEarlier: 'A review request does not pause the deletion deadline.',
            helpTitle: 'Getting help',
            helpLink: "If you think this is a mistake, ask for help and include the server's name.",
            filesLocked:
              'All server files and backups are inaccessible to users during suspension. If the suspension was a mistake, access to retained files returns once it is lifted.',
            neoReview: 'Request a Neo review',
            openTicket: 'Open a ticket',
            getHelp: 'Get help',
            // the central anti-alt review suspended the owner's account (docs/features/suspension.md)
            alt: {
              lead: 'Your Zaleris account was suspended by the anti-alt review on {date}. Zaleris allows one account per person, and the review found signs that this account belongs to someone who already has one.',
              leadUndated:
                'Your Zaleris account was suspended by the anti-alt review. Zaleris allows one account per person, and the review found signs that this account belongs to someone who already has one.',
              automatic: 'The review made this decision automatically.',
              decided: 'A person on the team made this decision.',
              groundsTitle: 'What the review found',
              ground: {
                network: 'This account was used from the same network as another account.',
                browser: 'This account was used from the same browser as another account.',
                discord: 'This account is linked to the same Discord account as another account.',
                payment: 'This account used the same payment details as another account.',
                ssh_key: 'This account added the same SSH key as another account.',
                handover: 'This account looks like it was handed over or sold to someone else after it was made.',
              },
              meansTitle: 'What this means',
              means:
                'All servers of this account are suspended, and the account cannot create new servers under the one-account rule.',
              appealTitle: 'Suspension policy',
              appeal: 'Anti-alt suspensions are permanent. Support cannot reverse them.',
            },
            // plugged.host: an unpaid paid server, paid now from Zaleris Funds (docs/features/dedicated.md)
            unpaid: {
              price: '30 days cost {price}.',
              priceFunds: '30 days cost {price}. Your Funds: {funds}.',
              short: "Your Funds don't cover the month.",
              payNow: 'Pay now',
              paid: 'Paid. Your server is no longer suspended.',
            },
          },
          contentNodeMaintenance:
            'This server is on a node that is currently under maintenance and cannot be accessed.',
          contentTransferring:
            'This server is currently being transferred and cannot be accessed until the transfer is complete.',
          contentInstallFailed: 'This server failed to install and cannot be accessed until acknowledged.',
          contentInstalling: 'This server is currently installing and cannot be accessed until completed.',
          contentRestoringBackup:
            'This server is currently restoring from a backup and cannot be accessed until completed.',
          contentBackupRestoreFailed:
            'This server failed to restore a backup and cannot be accessed until acknowledged. Its files may be incomplete.',
          button: {
            viewInstallLogs: 'View Installation Logs',
            acknowledgeFailure: 'Acknowledge Failure',
          },
          modal: {
            acknowledgeInstallFailure: {
              title: 'Acknowledge Installation Failure',
              content:
                'By acknowledging this installation failure, you are confirming that you are aware of the failed installation and have taken any necessary steps to resolve the issue. This will allow you to regain control over the server.',
            },
            acknowledgeBackupRestoreFailure: {
              title: 'Acknowledge Backup Restore Failure',
              content:
                'By acknowledging this backup restore failure, you are confirming that you are aware of the failed restore and that the server files may be incomplete. This will allow you to regain control over the server.',
            },
          },
        },
      },
      scheduleDynamicInput: {
        none: 'None',
        variable: 'Variable',
        enterVariable: 'Reading from a variable.',
        writeVariable: 'The result is stored in this variable.',
        useVariable: 'Use a variable instead of plain text',
        usePlainText: 'Use plain text instead of a variable',
        optionalPlaceholder: 'None (optional)',
      },
      serverWebsocket: {
        // plugged.host
        recovery: {
          offline: 'Node offline',
          sync: 'Last successful sync',
          download: 'Download server files',
          failed: 'Download unavailable. Try again.',
        },
        error: {
          connectionFailed: 'Unable to connect after multiple attempts. Please refresh the page.',
          connectionClosed: 'Connection to server was closed. Attempting to reconnect...',
          connectionRetry: 'Connection lost. Retrying (attempt {attempt})...',
          authFailed: 'Authentication failed. Attempting to refresh credentials... ({error})',
          authRefreshFailed: 'Failed to refresh credentials. Please refresh the page to try again.',
          permissionRevoked: 'Connection closed: your access to this server has been revoked.',
          tokenRefreshLoop: 'Authentication loop detected. Please refresh the page to try again.',
        },
        banner: {
          retrying: 'Retrying in {countdown}...',
        },
        listener: {
          toast: {
            backupCompleted: 'Backup completed successfully.',
            backupFailed: 'Backup failed.',
            backupDeleteFailed: 'Backup deletion failed.',
            backupRestoreCompleted: 'Backup restore completed successfully.',
            backupRestoreFailed: 'Backup restore failed.',
            installCompleted: 'Server Installation completed successfully.',
            installFailed: 'Server Installation failed.',
            transferFailed: 'Server transfer failed, the server remains on this node.',
            operations: {
              compressing: {
                completed: 'Compressed {files} to `{path}` in {time}.',
                failed: 'Failed to compress {files} to `{path}`:\n{error}',
                aborted: 'Compression of {files} to `{path}` was cancelled.',
              },
              decompressing: {
                completed: 'Decompressed `{path}` to `{destination}` in {time}.',
                failed: 'Failed to decompress `{path}` to `{destination}`:\n{error}',
                aborted: 'Decompression of `{path}` to `{destination}` was cancelled.',
              },
              pulling: {
                completed: 'Pulled `{destination}` in {time}.',
                failed: 'Failed to pull `{destination}`:\n{error}',
                aborted: 'Pull of `{destination}` was cancelled.',
              },
              copying: {
                completed: 'Copied `{path}` to `{destination}` in {time}.',
                completedMany: 'Copied `{path}` to `{destination}` ({files}) in {time}.',
                failed: 'Failed to copy `{path}` to `{destination}`:\n{error}',
                aborted: 'Copy of `{path}` to `{destination}` was cancelled.',
              },
              copyingMany: {
                completed: 'Copied {files} in {time}.',
                failed: 'Failed to copy {files}:\n{error}',
                aborted: 'Copy of {files} was cancelled.',
              },
              copyingRemote: {
                completedFrom: 'Copied {files} from remote server in {time}.',
                completedTo: 'Copied {files} to remote server in {time}.',
                failedFrom: 'Failed to copy {files} from remote server:\n{error}',
                failedTo: 'Failed to copy {files} to remote server:\n{error}',
                abortedFrom: 'Copy of {files} from remote server was cancelled.',
                abortedTo: 'Copy of {files} to remote server was cancelled.',
              },
              exportingBackup: {
                completed: 'Exported backup to `{destination}` in {time}.',
                failed: 'Failed to export backup to `{destination}`:\n{error}',
                aborted: 'Backup export to `{destination}` was cancelled.',
              },
            },
          },
        },
      },
      fileUpload: {
        title: 'Uploading {files}',
        adminAssets: 'Admin Assets',
        waiting: 'Waiting: {file}',
        uploading: 'Uploading: {file}',
        uploadingFolder: 'Uploading folder: {folder} ({files})',
        failed: 'Failed: {file}',
        failedFolder: 'Upload failed: {folder} ({files})',
        paused: 'Paused: {file}',
        pause: 'Pause upload',
        resume: 'Resume upload',
        cancel: 'Cancel upload',
        reselect: 'Re-select file to resume',
        badge: {
          uploading: 'Uploading',
          uploadingPercent: 'Uploading {percent}%',
          waiting: 'Waiting',
          paused: 'Paused',
          incomplete: 'Incomplete',
        },
        rateLimited: 'Your upload has been rate limited. Waiting...',
        cancelAllUploads: 'Cancel All Uploads',
        modal: {
          cancelAllUploads: {
            content: 'Are you sure you want to cancel all active uploads? Partially uploaded files will be discarded.',
          },
          uploadConflict: {
            title: 'Resolve Upload Conflicts',
            description: 'The following {items} already exist in `{directory}`.',
            alsoUploading: '{files} without conflicts will be uploaded either way.',
            source: 'Selected',
            selectedFolder: 'Contains {files}.',
            destination: 'Existing',
            skip: 'Skip',
            overwrite: 'Overwrite',
            merge: 'Merge',
            mergeHint: 'Existing files with the same name as one of the {files} will be overwritten.',
            rename: 'Rename',
            skipAll: 'Skip all',
            overwriteAll: 'Overwrite all',
            confirm: 'Upload {files}',
          },
        },
        toast: {
          uploading: 'Started uploading {files}...',
          conflictCheckFailed: 'Could not check for existing files; uploading anyway.',
          failed: 'Upload failed: {error}',
          cancelledFile: 'Successfully cancelled upload of `{file}`.',
          cancelledFolder: 'Successfully cancelled upload of `{folder}` ({files}).',
          wrongFile: 'Selected file does not match `{file}`; pick the same file to resume.',
          cancelledAll: 'All uploads have been cancelled.',
          completedServer: 'Finished uploading {files} to `{server}`.',
          completedAssets: 'Finished uploading {files} to the admin assets.',
          progressServer: 'Uploading {files} to `{server}`...',
          progressAssets: 'Uploading {files} to the admin assets...',
          showFiles: 'Show files',
        },
      },
      // plugged.host
      ads: {
        frameTitle: 'Advertisement',
        sponsored: 'Sponsored',
        // the house promo clips' buttons (docs/features/promos.md#promo-clips)
        promo: {
          skipTheWait: 'Get {name}',
          goPlus: 'Get {name}',
          freeTokens: 'Earn tokens',
        },
        adblock: {
          title: 'Ad Blocker Found',
          message:
            'The ads on this panel pay for its free servers. Please allow ads on this site, then reload the page.',
          button: {
            reload: 'Reload',
            closeIn: 'Close ({seconds})',
          },
        },
      },
      // plugged.host: profile badges' labels (shared/src/badges.rs)
      profileBadge: {
        supporter: 'Supporter',
        earlyBird: 'Early Bird',
        nightOwl: 'Night Owl',
        og: 'OG',
        builder: 'Builder',
        explorer: 'Explorer',
      },
      // plugged.host: the membership popup (docs/features/promos.md#the-popup)
      promo: {
        title: 'Get more with {name}',
        price: '{tokens} for {days} days',
        perks: {
          locations: 'The {name} locations',
          queueFirst: 'First in the start queue',
          queueAhead: 'Ahead of free users in the start queue',
          burst: 'Up to {percent}% more CPU on every server',
          noAds: 'No ads and no waiting room',
          fewerAds: 'No ads on the pages, only before a start',
          panelAccess: 'The panel included',
          neo: '{percent}% more neo usage',
          fasterBackups: 'Faster backups and archives',
        },
        progressLabel: 'Your tokens',
        progress: '{have} of {cost}',
        enough: 'You have enough: get {name} now.',
        get: 'Get {name}',
        notNow: 'Not now',
      },
      // plugged.host: the central service's plan in place of the memberships and earning
      // (elements/economy/CentralPlanCard.tsx, docs/features/central-plans.md)
      centralPlan: {
        earnCredits: 'Earn credits with Discord invites',
        exchange: 'Exchange tokens for credits',
        shortage: 'Short by',
        neoEarn: 'Unlock neo chat with a Zaleris plan. Complete sponsored links to earn tokens without spending money.',
        ten: '10 backups per server',
        three: '3 backups per server',
        week: '7 idle days',
        days: '3 idle days',
        cpu: '2 burst CPU cores',
        limbo: 'Free Limbo restores',
        store: '25% off Resource Store credit prices',
        premium: 'Premium locations',
        plus: 'Plus locations',
        neo: 'Unlock Neo chat',
        queue: 'Higher start priority',
        neoExchange: 'Unlock neo chat with a Zaleris plan. Exchange credits for tokens.',
        title: 'Your plan: {name}',
        free: 'Free has no end date.',
        renews: 'Renews on {date}.',
        ends: 'Ends on {date}. Automatic renewal is off.',
        pending: 'Moves to {plan} on {date}.',
        tokens: '{count} tokens',
        explainer: 'Your plan and tokens belong to your account and count for every service you sign in to with it.',
        managePlan: 'Change plan',
        earnTokens: 'Earn tokens',
      },
      // plugged.host: the sale's Holiday look (elements/economy/HolidaySale.tsx, docs/features/economy.md#sales)
      holidaySale: {
        defaultName: 'Holiday sale',
        percent: '{percent}%',
        offToday: 'off today',
        today: '{percent}% off today. Tomorrow {tomorrow}%.',
        peakToday: '{percent}% off today only. Tomorrow {tomorrow}%.',
        lastDay: 'Last day: {percent}% off.',
        peakLabel: '{percent}% on {date}',
        curveLabel: 'Percent off each day from {first} to {last}, the most on {date}: {peak}%.',
        strip: {
          today: '{name}: {percent}% off today, {tomorrow}% tomorrow.',
          lastDay: '{name}: {percent}% off, last day.',
          flat: '{name}: {percent}% off.',
          toStore: 'Open the store',
          toMemberships: 'See the memberships',
          dismiss: 'Hide until tomorrow',
        },
      },
      // plugged.host: neo's chat (elements/neo/, docs/features/neo.md), in the Pelican panel's words
      neo: {
        name: 'neo',
        launcher: {
          open: 'Ask {name}',
          working: 'Working…',
          approve: 'Needs you',
          done: 'Done',
          off: '{name} is off',
        },
        header: {
          account: 'your {app} assistant',
          history: 'Earlier chats',
          settings: '{name} settings',
        },
        button: {
          history: 'Earlier chats',
          newChat: 'New chat',
          settings: '{name} settings',
          minimize: 'Minimize ({name} keeps working)',
          back: 'Back to the chat',
          resize: 'Drag to resize, double-click to reset',
          send: 'Send',
          stop: 'Stop',
          attach: 'Add images (or paste or drop them)',
          removeImage: 'Remove image',
          approve: 'Approve',
          deny: 'Decline',
          approveAll: 'Approve all ({count})',
          retry: 'Try again',
          turnOn: 'Turn {name} on',
          agree: 'Got it, start',
          model: 'Model',
          deleteChat: 'Delete this chat',
          confirmDelete: 'Tap again to delete',
          deleteHistory: 'Delete my {name} history',
        },
        composer: {
          placeholder: 'Message {name}…',
          imageType: 'Only PNG, JPEG, WebP or GIF images up to 20 MB.',
          imageLimit: 'Up to {count} images per message.',
          imageUnreadable: '{name} could not read that image. Try a PNG or JPEG screenshot.',
        },
        empty: {
          serverTitle: 'What should I do on {server}?',
          serverBody: 'I read the console and files, make the changes and check they work.',
          accountTitle: 'What can I do for you?',
          accountBody:
            'I can create and resize servers, check your account and answer questions. For work inside a server, open me on its page.',
        },
        suggestions: {
          crash: {
            label: 'Fix a crash',
            prompt: 'My server crashed or will not start. Find out why and fix it.',
          },
          lag: {
            label: 'Fix lag',
            prompt: 'My server is lagging. Find out why and make it run smoother.',
          },
          plugin: {
            label: 'Add a plugin',
            prompt: 'Recommend and install a good plugin or mod for my server.',
          },
          backup: {
            label: 'Back up',
            prompt: 'Make a backup of my server.',
          },
          create: {
            label: 'New server',
            prompt: 'Create a new server for me.',
          },
          allowance: {
            label: 'My allowance',
            prompt: 'How much CPU, memory and disk do I have left?',
          },
          tokens: {
            label: 'Earn tokens',
            prompt: 'How can I earn tokens and credits?',
          },
        },
        message: {
          image: 'Image',
          thought: 'Thinking',
          working: '{name} is working…',
          showChange: 'Show change',
          showOutput: 'Show output',
          auto: 'ran without asking',
        },
        status: {
          queued: 'queued',
          pendingApproval: 'waiting for you',
          approved: 'approved',
          executing: 'running…',
          done: 'done',
          failed: 'failed',
          denied: 'declined',
          skipped: 'not run',
        },
        risk: {
          destructive: 'Hard to undo',
          critical: 'Cannot be undone, or costs you something',
        },
        // plugged.host: one more day's worth of usage for tokens, under a limit notice
        extra: {
          offer: "One more day's worth for {tokens}",
          buy: 'Get it',
          earn: 'Earn tokens',
        },
        notice: {
          limitedShort: 'You have reached your short-term {name} limit. It resets {time}.',
          limitedLong: 'You have reached your long-term {name} limit. It resets {time}.',
          limitedModel:
            "You have used up this model's usage for now. It resets {time}. Pick another model below to keep going.",
          limitedImages: 'You have sent as many images as your limit allows for now. It resets {time}.',
          modelNotAllowed: '{model} needs {plan}. Pick another model below.',
          modelUnavailable: 'The model you picked is not available right now. Pick another model below.',
          unavailable: '{name} is unavailable right now. Please try again in a moment.',
          unlinked: '{name} needs your Zaleris account to be connected.',
          refused: '{name} could not help with that request.',
          rateLimited: 'You are sending messages very quickly. Wait a moment and try again.',
          connection: 'The connection to {name} was lost. Please try again.',
          disabled: '{name} is turned off.',
          consent: 'Please read and accept the notice first.',
          noAccess: 'You no longer have access to this server.',
          notYours: 'This conversation belongs to someone else.',
          soon: 'soon',
          model: 'This model',
          plan: 'a membership',
        },
        blocked: {
          disabled: '{name} is not available on this panel right now.',
          noAccess: 'You cannot use {name} on this server.',
          offBody: 'Turn it back on to chat and let it work on your servers.',
          failed: '{name} could not be loaded.',
        },
        consent: {
          title: 'Before you start',
          bodyNamed:
            "{name} is an agentic AI assistant: it doesn't just answer, it carries out tasks on your servers and account for you. To do that, what you type and what {name} reads from your server (console output, file contents) is sent to our AI providers: {providers}. Passwords and tokens are masked before anything is sent.",
          bodyGeneric:
            "{name} is an agentic AI assistant: it doesn't just answer, it carries out tasks on your servers and account for you. To do that, what you type and what {name} reads from your server (console output, file contents) is sent to the AI providers this panel uses. Passwords and tokens are masked before anything is sent.",
          approvals:
            '{name} asks before it changes anything on your server. You can turn {name} off, or let it act without asking, under the gear icon.',
          legal: 'Legal questions: {email}',
          privacy: 'Privacy requests: {email}',
        },
        settings: {
          enabled: 'Enable {name}',
          enabledHint: 'Turning this off stops {name} everywhere: it no longer chats or acts on your servers.',
          autoApprove: 'Let {name} make changes without asking',
          autoApproveHint:
            'When off (recommended), {name} asks before it edits or deletes files, runs console commands, or starts and stops a server. Reading is never asked.',
          usage: 'Usage',
          usageHintNoprofit: 'Limits come from your Zaleris account.',
          usageHint: 'Each bar fills as you use {name} and empties when its window resets.',
          hours: '{hours}-hour window',
          days: '{days}-day window',
          weekly: 'Weekly',
          resets: 'resets {time}',
          notStarted: 'not started',
          unlinked: "{name} isn't connected to your Zaleris account yet.",
          unavailable: 'Usage is unavailable right now.',
          unlimitedModels: 'Models without a bar here have no usage limit.',
          history: 'Chat history',
          historyHint: 'Conversations are kept for {days} days.',
          deleted: 'Your {name} history was deleted.',
          privacyNamed:
            'What you type and what {name} reads from your servers is sent to AI providers ({providers}). Secrets are masked first.',
          privacyGeneric:
            'What you type and what {name} reads from your servers is sent to the AI providers this panel uses. Secrets are masked first.',
          support: 'Open support',
        },
        meter: {
          hours: '{hours}h',
          days: '{days}d',
          week: 'Week',
          title: '{window}: {percent}% used · {time}',
          noLimit: 'No usage limit',
        },
        models: {
          multiplier: '{multiplier}x usage',
          ownLimit: 'Own usage limit',
          featured: 'Featured',
        },
        history: {
          empty: 'No earlier chats here yet. When you start a new chat, the old one is kept here.',
          untitled: 'Untitled chat',
          oneMessage: '1 message',
          messages: '{count} messages',
        },
        askLog: 'mclo.gs found problems in my server log ({url}). Please find the cause and fix it.',
      },
    },
    pages: {
      oobe: {
        welcome: {
          title: 'Welcome to Calagopus',
          subtitle: "Let's get your game server management system up and running!",
          wizardIntro: 'This setup wizard will guide you through:',
          steps: {
            account: 'Creating your administrator account',
            settings: 'Configuring essential system settings',
            location: 'Setting up your server location',
            node: 'Adding your first node',
            server: 'Deploying your first game server',
          },
          button: {
            start: 'Get Started',
          },
        },
        register: {
          title: 'Create Administrator Account',
          alert: {
            title: 'Security Notice',
            description:
              'Choose a strong password. This account will have complete administrative access to all servers and settings.',
          },
          form: {
            usernamePlaceholder: 'admin',
            email: 'Email Address',
            emailPlaceholder: 'admin@example.com',
            firstNamePlaceholder: 'Alan',
            lastNamePlaceholder: 'Turing',
            passwordPlaceholder: 'Enter a strong password',
            confirmPasswordPlaceholder: 'Re-enter your password',
          },
          button: {
            create: 'Create Account & Continue',
          },
        },
        login: {
          title: 'Log back in',
          alert: 'You got logged out during the setup process. Please log back in to continue where you left off.',
          form: {
            usernamePlaceholder: 'admin',
            passwordPlaceholder: 'Enter a strong password',
          },
          button: {
            login: 'Log in & Continue',
          },
        },
        location: {
          title: 'Location Configuration',
          form: {
            locationName: 'Location Name',
            locationNamePlaceholder: 'My home',
            locationFlag: 'Location Flag',
            locationFlagPlaceholder: 'The best country',
            backupName: 'Backup Configuration Name',
            backupNamePlaceholder: 'Unicorn Cloud',
            backupDisk: 'Backup Disk',
            backupDiskPlaceholder: 'Backup Disk',
          },
          button: {
            create: 'Create & Continue',
          },
        },
        node: {
          title: 'Node Configuration',
          allocationsTitle: 'Allocations Configuration',
          form: {
            namePlaceholder: 'My Server',
            urlDescription: 'Used for internal communication with the node.',
            publicUrlDescription: 'used for websocket/downloads',
            ip: 'IP',
          },
          error: {
            noLocations: 'Something went wrong. No locations were found.',
          },
          button: {
            create: 'Create & Continue',
          },
        },
        nodeConfiguration: {
          title: 'Node Configuration',
          error: {
            noNodes: 'Something went wrong. No nodes were found.',
            connectionError:
              'The panel could not reach the node. Check that wings is running and that the node URL (including the port) is correct.',
            frontendConnectionError:
              'Your browser could not reach the node. Check the (public) URL, TLS certificate and firewall. Websockets and downloads depend on this connection.',
          },
          successMessage: 'The connection to your node was successfully verified. You may now continue.',
          configurationDescription: 'Place this into the configuration file at `{file}` or run:',
          button: {
            verify: 'Verify Connection',
          },
        },
        configuration: {
          title: 'Application Settings',
          form: {
            applicationName: 'Application Name',
            applicationNamePlaceholder: 'Calagopus',
            applicationUrl: 'Application URL',
            registration: 'Enable Registration',
            registrationDescription: 'Allow new users to register their own account.',
            securityKeys: 'Enable Security Keys',
            securityKeysDescription:
              'Allow users to sign in with passkeys and hardware security keys, scoped to {rpId}. You can change this later in the admin settings.',
          },
          button: {
            submit: 'Update Settings & Continue',
          },
        },
        eggRepositories: {
          title: 'Egg Repositories',
          description: 'These are the source repositories of your eggs. You may change these repositories at any time.',
          repositories: {
            pterodactylGame: {
              title: 'Pterodactyl Game Eggs',
              description: 'Eggs for games like Minecraft, Terraria, and a lot more.',
              nest: 'Games',
            },
            pterodactylApplication: {
              title: 'Pterodactyl Application Eggs',
              description: 'Eggs for applications like Grafana, Meilisearch, and various databases.',
              nest: 'Applications',
            },
            pterodactylGeneral: {
              title: 'Pterodactyl Generic Eggs',
              description: 'Eggs for generic application runtimes like Node JS, Java, and Rust.',
              nest: 'Generic',
            },
          },
        },
        server: {
          title: 'Server',
          existingServer: 'A server has already been created. You can change the settings later in the admin menu.',
          egg: {
            title: 'Egg',
            description: "Let's get your first server up and running. What egg would you like to use?",
            nestDescription:
              'To start using this egg, you will need to create a nest, nests are collections of eggs. Give it a name:',
          },
          server: {
            title: 'Server',
            nestDescription:
              'To start using this egg, you will need to create a nest, nests are collections of eggs. Give it a name:',
          },
          error: {
            noNodes: 'Something went wrong. No nodes were found.',
          },
          button: {
            create: 'Create & Continue',
          },
        },
        finished: {
          title: 'Setup Complete!',
          subtitle: 'Your Calagopus panel is ready to use',
          setupTitle: "What We've Set Up",
          items: {
            account: 'Administrator Account',
            configuration: {
              title: 'System Configuration',
              subtitle: 'Panel settings and preferences configured',
            },
            eggRepositories: {
              title: 'Egg Repositories',
              subtitle: '{count} repositories',
            },
            location: 'Location',
            node: 'Node',
            server: 'Server',
          },
          badge: {
            skipped: 'Skipped',
          },
          button: 'Go to Dashboard',
        },
      },
      auth: {
        button: {
          login: 'Login',
          loginWith: 'Login with {name}',
        },
        alert: {
          urlMismatch:
            'The application URL does not match the current URL. Expected: `{appUrl}`, Current: `{currentUrl}`.',
        },
        login: {
          error: {
            usernameRequired: 'Please enter a username',
            registrationDisabled: 'No matching Account could be found and registration is currently disabled.',
            userAlreadyExists: 'An account with this username or email already exists.',
            securityKeyRequired:
              'This account requires two-factor authentication, sign in with a security key instead.',
            passwordLoginDisabled:
              'Password sign-in is turned off on this panel, use one of the options below instead.',
            noprofitFailed: 'Signing in with Zaleris did not work. Please try again.',
            noprofitExpired: 'That sign-in took too long or was already used. Please try again.',
            noprofitAdminsOnly: 'This panel is not open yet: only Zaleris admins can sign in for now.',
            noprofitUsernameTaken:
              'A panel account with your Zaleris username already exists. Ask an administrator to link it.',
          },
          noprofit: {
            title: 'Sign in',
            redirecting: 'Taking you to Zaleris…',
            retry: 'Try again',
            localLink: 'Administrator sign-in',
            backLink: 'Back to Zaleris sign-in',
          },
          passkey: {
            error: {
              notSupported: 'Your browser does not support passkeys.',
              unexpected: 'An unexpected error occurred while using your passkey.',
              cancelled: 'Passkey request was cancelled.',
              dismissed:
                'You dismissed or did not interact with the passkey prompt. The used key could also be not registered.',
              invalidState: 'This passkey is not available or already registered.',
              notSupportedType: 'Your browser or device does not support this type of passkey.',
              securityError: 'Passkeys can only be used over HTTPS and with a valid domain.',
              authenticatorError: 'Something went wrong with the authenticator.',
              constraintError: 'The authenticator could not meet the required constraints.',
              noUsernamelessKey:
                'No passkey that can be used without a username was found on this device. If you have one that was set up without "Allow signing in without a username", enter your username first and it will work as usual.',
            },
          },
          step: {
            username: {
              title: 'Login',
              subtitle: 'Enter your username or email address to continue',
              subtitleProviderOnly: 'Choose a provider to continue',
              form: {
                usernamePlaceholder: 'Your username',
                usernameOrEmailPlaceholder: 'Your username or email address',
              },
              link: {
                forgotPassword: 'Forgot Password',
                notRegistered: 'Not registered?',
                createAccount: 'Create account',
              },
              button: {
                passkeyLogin: 'Sign in with a Passkey',
                oauthLogin: 'OAuth Login',
              },
            },
            passkey: {
              title: 'Authenticate with Passkey',
              subtitle: 'We found a passkey associated with {username}',
              button: {
                usePasskey: 'Use Passkey',
                usePassword: 'Use Password',
              },
            },
            password: {
              title: 'Enter Password',
              subtitle: 'Please enter your password for {username}',
              form: {
                passwordPlaceholder: 'Enter your password',
              },
              button: {
                signIn: 'Sign In',
                forgotPassword: 'Forgot Password',
              },
            },
            totp: {
              title: 'Two-Factor Authentication',
              welcomeBack: 'Welcome back {username}!',
              enterCode: 'Enter the 6-digit code from your authenticator app',
              button: {
                verify: 'Verify Code',
                useRecoveryCode: 'Use Recovery Code',
                useTotp: 'Use TOTP',
              },
            },
            email: {
              subtitle: 'We can email you a one-time code to finish signing in.',
              enterCode: 'Enter the 6-digit code we sent to your email address',
              button: {
                useEmail: 'Email me a code',
                sendCode: 'Send Code',
                resend: 'Resend Code',
                resendIn: 'Resend Code ({seconds}s)',
              },
            },
            totpRecovery: {
              subtitle: 'Enter a recovery code',
              form: {
                label: 'Recovery Code',
                placeholder: 'Enter a recovery code',
              },
            },
          },
        },
        register: {
          title: 'Register',
          subtitle: 'Please enter your details to register',
          form: {
            usernamePlaceholder: 'Your username',
            emailPlaceholder: 'you@example.com',
            firstNamePlaceholder: 'Your first name',
            lastNamePlaceholder: 'Your last name',
            passwordPlaceholder: 'Enter a strong password',
          },
          button: {
            register: 'Register',
          },
        },
        forgotPassword: {
          title: 'Forgot Password',
          subtitle: 'Enter your email to receive instructions on how to reset your password',
          form: {
            emailPlaceholder: 'you@example.com',
          },
          button: {
            request: 'Request Password Reset',
          },
          success: 'An email has been sent to you with instructions on how to reset your password.',
        },
        verifyEmail: {
          title: 'Verify Email',
          success: 'Your email address **{email}** has been verified.',
          failed: 'This verification link is invalid or has expired. Request a new one and try again.',
          button: {
            continue: 'Continue',
          },
        },
        resetPassword: {
          title: 'Reset Password',
          subtitle: 'Please enter your new password',
          form: {
            passwordPlaceholder: 'Enter a strong password',
            confirmPasswordPlaceholder: 'Re-enter your password',
          },
          button: {
            reset: 'Reset Password',
          },
          toast: {
            success: 'Password has been reset.',
          },
        },
        oauth: {
          title: 'Authenticate with OAuth',
          subtitle: 'Choose any of the providers below to login',
        },
      },
      account: {
        // plugged.host
        createServer: {
          title: 'Create server',
          subtitle: 'Choose your setup, then create the server.',
          button: 'Create server',
          // plugged.host: Free or Paid first on the page while Paid is on sale (docs/features/dedicated.md)
          kind: {
            title: 'Server type',
            free: 'Free',
            freeText: 'Uses your free allowance.',
            paid: '{name} (dedicated)',
          },
          disabled: 'Creating servers is turned off.',
          noPlan: 'Your account has no plan to create servers with.',
          nothingOffered: 'There are no games you can deploy right now. Please contact the panel admin.',
          // plugged.host: docs/features/promos.md#offers
          offers: {
            store: 'Get more in the Resource Store',
          },
          details: 'Details',
          name: 'Server Name',
          randomName: 'Generate random name',
          game: 'Game',
          software: 'Server software',
          softwareDescription: 'Which flavour of the game server do you want to run?',
          location: 'Location',
          noLocations: 'No locations are configured. Please contact the panel admin.',
          locationLocked: 'Needs {tier}',
          locationFull: 'Full right now',
          latency: '{ms} ms',
          full: 'Full',
          noCapacity: 'No capacity for the selected resources',
          tiers: {
            free: 'Free',
            premium: 'Premium',
          },
          uptime: {
            free: 'No uptime guarantee',
            plus: 'Best Performance',
            premium: '99.99% uptime',
          },
          freeTier: 'Included with all plans',
          getTier: 'Get {name}',
          // plugged.host: the central service's plans that open these locations (docs/features/central-plans.md)
          centralTier: { plus: 'Pro', premium: 'Max' },
          resources: 'Resources',
          resourcesDescription: 'Pick a plan, or configure custom values.',
          planSize: '{cpu}% CPU · {memory} MB Memory · {disk} MB Disk Space',
          planUnavailable: 'Exceeds your remaining allowance',
          cpu: 'CPU',
          memory: 'Memory',
          disk: 'Disk Space',
          eula: 'I agree to the Minecraft End User License Agreement (EULA)',
          eulaDescription:
            'By creating this server, you agree to the Minecraft EULA (https://aka.ms/MinecraftEULA). The EULA will be automatically accepted on your server so it starts immediately without pausing.',
          deploy: 'Create server',
          deploying: 'Creating server...',
          // the create page's footer: what the server takes from the plan and what is left (as switched.cloud's)
          summary: {
            uses: 'Uses {cpu} CPU, {memory} memory and {disk} disk of your plan',
            left: 'Left in your plan: {cpu} CPU, {memory} memory, {disk} disk',
          },
          partner: {
            badge: 'Partner',
            text: 'Want to sell ranks or perks on your server?',
            cta: 'Use ForgeStore',
          },
          reason: {
            limit: 'This would exceed your resource or server limit.',
            game: 'Please select a game.',
            location: 'Please choose a valid location.',
            name: '{name} is required (max {max} characters).',
          },
          toast: {
            failed: 'Could not create server',
          },
          standing: {
            blocked:
              'Your account standing is {level}, so you cannot create free servers right now. Paid servers are still open to you.',
            blockedUntil:
              'Your account standing is {level}, so you cannot create free servers until {date}. Paid servers are still open to you.',
            view: 'View your standing',
          },
          // the central service's Discord gate for free servers (docs/features/anti-alt.md)
          discordGate: {
            missing:
              'Free servers need a Discord account linked to your Zaleris account. Link one, then come back here.',
            tooNew:
              'Free servers need a Discord account that is at least {days} days old. Yours is old enough on {date}.',
            tooNewUndated: 'Free servers need a Discord account that is at least {days} days old. Yours is newer.',
            tooNewPlain: 'Your Discord account is too new for a free server. Try again later.',
            shared:
              'Your Discord account is already linked to another Zaleris account. Free servers need a Discord account that is yours alone.',
            other: "Your Zaleris account can't create free servers right now.",
            link: 'Discord on Zaleris',
          },
        },
        // plugged.host: the paid plans' own page, with CPU threads and memory of their own (docs/features/dedicated.md)
        dedicated: {
          description:
            '{name} servers have CPU threads and memory of their own. Build yours below, send the order, and the team sets it up for you.',
          subtitle: 'Servers with CPU threads and memory of their own, paid in 30-day periods from your Zaleris Funds.',
          benefits: {
            title: 'What you get',
            threads: 'Dedicated CPU threads',
            memory: 'Dedicated memory',
            queue: 'No start queue and no waiting room',
            limbo: 'Never parked by Limbo, and outside your free allowance',
          },
          funds: {
            title: 'Your Funds',
            note: 'New orders · Pay once for 30 days. Auto-renew is off. Pay again or enable renewal in Billing before expiry to avoid suspension and deletion.',
            support:
              'Paid servers are ordered through support: build your server, send the ticket, and the team sets it up for you.',
          },
          servers: {
            title: 'Your paid servers',
          },
          perMonth: '{price} / 30 days',
          sizeOf: '{threads} threads · {memory} GB · {disk} GB',
          sizeOfOne: '{threads} thread · {memory} GB · {disk} GB',
          // the player builds the size, the price follows (PaidBuilder.tsx)
          build: {
            title: 'Build your server',
            description: 'Pick its size. The price below follows from it.',
            threads: 'CPU threads',
            memory: 'Memory',
            disk: 'Storage',
            threadsValue: '{threads} threads',
            threadOne: '{threads} thread',
            gb: '{gb} GB',
            perThread: '{price} per thread',
            perGb: '{price} per GB',
            free: 'the first {free} free',
            extra: '{percent}% more for each above {min}',
            diskShared:
              "CPU threads and memory are your server's alone. Storage is shared with the node, like on every server.",
            soldOut: 'Sold out at this size',
            noLocations: 'No location has paid servers right now.',
            noPrice: 'This size has no price yet.',
            option: '{size} · {price}',
            included: 'included',
          },
          order: 'Order through support',
          orderSubject: '{name} order: {size}',
          orderBody: 'I would like to order a {name} server: {size} for {price} a month.',
          orderLocation: 'Location: {location}',
          orderGame: 'Game: {game}',
          empty: 'Paid servers are not on sale right now. Open a support ticket if you need one.',
          history: 'Payment history on Zaleris',
          addFunds: 'Add Funds',
          // where free players meet Paid: the create page, the start queue, the waiting room
          upsell: {
            card: 'CPU threads and memory of your own. No start queue, no waiting room.',
            from: 'From {price} / 30 days',
            build: 'Build yours',
            wait: 'Paid servers never wait here. {name} from {price} / 30 days.',
            waitNoPrice: 'Paid servers never wait here.',
          },
          // ordered here and paid with Zaleris Funds (PaidBuilder.tsx)
          modal: {
            funds: 'Your Funds: {funds}',
            fundsLoading: 'Checking your Funds…',
            left: 'Left after paying: {rest}',
            renewal:
              'Pay once for 30 days. Auto-renew is off. Pay again or enable renewal in Billing before expiry to avoid suspension and deletion.',
            short: 'You need {missing} more Funds.',
            pay: 'Pay {price} and create',
            paid: 'Paid {price}. Your server is being set up.',
          },
        },
        home: {
          empty: {
            title: 'No Servers',
            description:
              'This account has no servers yet. Servers created for it, or shared with it as a subuser, show up here.',
          },
          emptyGroup: 'This group is empty. Drag a server here to add it.',
          emptyAccess: "You don't have access to any servers!",
          waitingEdge: 'Waiting for an Edge node (up to 10 minutes)',
          creatingEdge: 'Creating server…',
          paidBadge: 'Paid', // plugged.host: a paid server in the list (docs/features/dedicated.md)
          // plugged.host: the review prompt, the same neutral ask for everyone (docs/features/reviews.md)
          review: {
            title: 'How is {app} working for you?',
            body: 'Tell other players how it went in a review on {site}, good or bad.',
            write: 'Write a Review',
          },
          card: {
            cpu: 'CPU',
            memory: 'RAM',
            disk: 'Disk',
            loading: 'Loading...',
            stateUptime: '{state} · {uptime}',
            powerActions: 'Power Actions',
          },
          title: 'Servers',
          tooltip: {
            removeFromGroup: 'Remove from Group',
            addToGroup: 'Add to Group',
            addServerToGroup: 'Add Servers to Group',
            groupActions: 'Group Actions',
            noGroups: 'No groups available to add server to',
            noGroup: 'This server is not in any group',
            foreign: 'This server is owned by another user, you have access to it as a subuser or administrator',
          },
          tabs: {
            groupedServers: {
              title: 'Grouped Servers',
              page: {
                empty: {
                  title: 'No Server Groups',
                  description:
                    'Every server is listed on its own. Create a group to sort servers into sections and reorder them by dragging.',
                  descriptionReadOnly: 'Every server is listed on its own.',
                },
                button: {
                  createGroup: 'Create Group',
                },
                modal: {
                  createServerGroup: {
                    title: 'Create Server Group',
                    toast: {
                      created: 'Server group created.',
                    },
                  },
                  editServerGroup: {
                    title: 'Edit Server Group',
                    toast: {
                      updated: 'Server group updated.',
                    },
                  },
                  deleteServerGroup: {
                    title: 'Confirm Server Group Deletion',
                    content: 'Are you sure you want to delete **{group}** from your account?',
                    toast: {
                      deleted: 'Server group deleted.',
                    },
                  },
                  addServerToGroup: {
                    title: 'Add Servers to {group}',
                    noServers: 'All servers are already in this group.',
                    toast: {
                      added: '{servers} added to group.',
                    },
                  },
                  removeServerFromGroup: {
                    title: 'Confirm Server Removal',
                    content: 'Are you sure you want to remove **{server}** from **{group}**?',
                    toast: {
                      removed: 'Server removed from group.',
                    },
                  },
                },
                drag: {
                  blocked: {
                    alreadyInGroup: {
                      title: 'Already in this group',
                      description: 'This server is already part of {group}.',
                    },
                    groupFull: {
                      title: 'Group is full',
                      description: 'A group cannot hold more than {max} servers.',
                    },
                  },
                  toast: {
                    moved: 'Server moved to {group}.',
                  },
                },
              },
            },
            allServers: {
              title: 'All Servers',
              page: {
                input: {
                  showOtherUsersServers: "Show other user's servers",
                },
                modal: {
                  addToServerGroup: {
                    title: 'Add {server} to Server Group',
                    form: {
                      serverGroup: 'Server Group',
                    },
                  },
                },
              },
            },
          },
          bulkActions: {
            selectionMode: 'Selection Mode',
            select: 'Select server',
            deselect: 'Deselect server',
            success: 'Successfully {action} {servers}.',
            partial: 'Successfully {action} {successfulServers}. {failedServers} failed.',
            held: '{servers} wait before starting: open each to continue.', // plugged.host
            groupActions: 'Group Actions',
          },
        },
        admin: {
          title: 'Admin',
        },
        account: {
          title: 'Account',
          alert: {
            requireTwoFactor: {
              title: 'Two-Factor Authentication Required',
              description:
                'Two-Factor Authentication is required on your account. Please set it up below to continue using the panel.',
            },
            verifyEmail: {
              title: 'Email Verification Required',
              description:
                'Please verify **{email}** to continue using the panel. Check your inbox for the verification link.',
              sent: 'Verification email sent to {email}.',
              button: {
                resend: 'Resend Verification Email',
              },
            },
            frozen: {
              title: 'Account Frozen',
              description:
                'Your account has been frozen. You cannot make changes to your account until it is unfrozen. Please contact an administrator for more information.',
            },
          },
          containers: {
            noprofit: {
              title: 'Zaleris',
              description:
                'You sign in with your Zaleris account **{username}**. Your password and two-factor authentication are managed there.',
              credits: 'Credits',
              // plugged.host: real money on the Zaleris account
              funds: 'Funds',
              ultra: 'Ultra',
              plan: 'Plan',
              planValue: '{cpu}% CPU, {memory} memory, {disk} disk',
              discord: 'Discord',
              discordNotLinked: 'Not linked',
              button: {
                manage: 'Manage on Zaleris',
              },
            },
            // plugged.host: the account's standing (docs/features/standing.md)
            standing: {
              title: 'Standing',
              description:
                'Every suspension of one of your servers for breaking the rules counts here. The more there are, the longer you cannot create new servers.',
              level: 'Level',
              suspensions: 'Suspensions',
              create: 'Creating servers',
              createAllowed: 'Allowed',
              createBlocked: 'Not allowed',
              createBlockedUntil: 'Not allowed until {date}',
              details: 'Details',
            },
            // plugged.host: profile badges (docs/features/promos.md#profile-badges)
            badges: {
              title: 'Badges',
              description:
                'Pick a badge to show next to your name, in the sidebar, on servers you share and in their chat. Each is {tokens}, yours for good.',
              descriptionOwned:
                'The badge shown next to your name, in the sidebar, on servers you share and in their chat.',
              buy: 'Buy · {tokens}',
              show: 'Show',
              shown: 'Shown',
              hide: 'Show no badge',
              balance: 'You have {balance}.',
              earn: 'Earn tokens',
              toast: {
                bought: 'Badge bought.',
              },
            },
            password: {
              title: 'Password',
              button: {
                logOutOthers: 'Log Out Others',
              },
              toast: {
                updated: 'Password updated successfully.',
              },
              form: {
                newPassword: 'New Password',
                confirmNewPassword: 'Confirm New Password',
              },
              modal: {
                logOutOtherSessions: {
                  title: 'Log Out Other Sessions',
                  content:
                    'Your password has been updated. Do you want to log out every session except the one you are currently using? Any other device signed into your account will have to log in again.',
                  toast: {
                    deleted: '{sessions} deleted.',
                  },
                },
              },
            },
            email: {
              title: 'Email',
              toast: {
                updated: 'Email updated successfully.',
                pending: 'Confirmation link sent to {email}. Your address changes once you open it.',
              },
              form: {
                newEmail: 'New Email',
              },
            },
            twoFactor: {
              title: 'Two-Factor Authentication',
              toast: {
                disabled: 'Two-factor authentication disabled successfully.',
                enabled: 'Two-factor authentication enabled successfully. Please copy your recovery codes.',
              },
              modal: {
                disableTwoFactor: {
                  title: 'Disable Two-Factor Authentication',
                  description: 'Disabling two-factor authentication will make your account less secure.',
                },
                setupTwoFactor: {
                  title: 'Setup Two-Factor Authentication',
                  description:
                    "Help protect your account from unauthorized access. You'll be prompted for a verification code each time you sign in.",
                  descriptionQR:
                    'Scan the QR code above using the two-factor authentication app of your choice. Then, enter the 6-digit code generated into the field below.',
                },
                recoveryCodes: {
                  title: 'Recovery Codes',
                  description:
                    'Below are your recovery codes. Store these in a safe place. If you lose access to your authentication device, you can use these codes to regain access to your account.',
                },
              },
              button: {
                setupTwoFactor: 'Setup Two-Factor',
                enableEmail: 'Enable Email',
                disableEmail: 'Disable Email',
                securityKeys: 'Security Keys',
              },
              twoFactorLastUsed: 'Last used: {timestamp}',
              none: 'No second factor is set up on your account yet.',
              requirementMet: 'Your account meets the two-factor requirement.',
              requirementUnmet: 'Your account does not meet the two-factor requirement yet.',
              enum: {
                twoFactorMethod: {
                  totp: 'Authenticator App',
                  securityKey: 'Security Key',
                  email: 'Email',
                },
              },
            },
            emailTwoFactor: {
              toast: {
                disabled: 'Email two-factor disabled successfully.',
              },
              modal: {
                enable: {
                  title: 'Enable Email Two-Factor',
                  description:
                    'A one-time code will be sent to **{email}** each time you sign in. Anyone with access to that mailbox can sign in as you.',
                },
                disable: {
                  title: 'Disable Email Two-Factor',
                  description: 'Disabling email two-factor will make your account less secure.',
                },
              },
            },
            passwordLogin: {
              title: 'Password Login',
              enabled: 'You can sign in with your password.',
              disabled: 'Password login is turned off. Only your security keys can sign you in.',
              toast: {
                updated: 'Password login updated successfully.',
              },
              tooltip: {
                needsSecurityKey: 'Add a security key before turning off password login.',
              },
              modal: {
                disable: {
                  title: 'Disable Password Login',
                  description:
                    'Your password will no longer sign you in anywhere, including SFTP. Only your security keys will work, so make sure you can use one before continuing.',
                },
                enable: {
                  title: 'Enable Password Login',
                  description: 'Your password will be able to sign you in again.',
                },
              },
            },
            account: {
              title: 'Account Details',
              toast: {
                updated: 'Account details updated successfully.',
              },
            },
            preferences: {
              title: 'Preferences',
              form: {
                toastPosition: 'Toast Position',
                startOnGroupedServers: 'Start on the Grouped Servers page',
                redactAddresses: 'Hide server addresses (best effort, for screen sharing)',
              },
            },
            avatar: {
              title: 'Avatar',
              toast: {
                updated: 'Avatar updated successfully.',
                removed: 'Avatar removed successfully.',
                loadFailed: 'Failed to load image preview. Please ensure the file is a valid image.',
              },
              form: {
                avatar: 'Avatar',
              },
            },
          },
        },
        securityKeys: {
          title: 'Security Keys',
          subtitle: '{current} of {max} maximum security keys created.',
          table: {
            columns: {
              credentialId: 'Credential ID',
            },
          },
          tooltip: {
            secureContextRequired: 'A secure context (HTTPS) is required to use security keys.',
            limitReached: 'You are limited to {max} security keys.',
            disabled: 'Security keys have been disabled by an administrator.',
          },
          alert: {
            disabled:
              'Security keys have been disabled by an administrator. Your existing keys are listed below and can still be removed, but they cannot be used to sign in and no new keys can be created.',
          },
          modal: {
            createSecurityKey: {
              title: 'Create Security Key',
              allowUsernamelessLogin: 'Allow signing in without a username',
              allowUsernamelessLoginDescription:
                'Saves the passkey onto the device so you can pick it from a list instead of typing your username. Hardware security keys have limited storage and may refuse it - if setup fails, turn this off and try again.',
              toast: {
                created: 'Security key created successfully.',
                aborted: 'Security key creation aborted.',
              },
            },
            editSecurityKey: {
              title: 'Edit Security Key',
              toast: {
                updated: 'Security key updated successfully.',
              },
            },
            deleteSecurityKey: {
              title: 'Confirm Security Key Deletion',
              content: 'Are you sure you want to delete **{key}** from your account?',
              toast: {
                deleted: 'Security key deleted successfully.',
              },
            },
          },
        },
        sessions: {
          title: 'Sessions',
          button: {
            deleteOthers: 'Log Out Others',
          },
          tooltip: {
            noOtherSessions: 'There are no other sessions to log out.',
          },
          table: {
            columns: {
              thisDevice: 'This Device?',
              userAgent: 'User Agent',
            },
          },
          modal: {
            deleteSession: {
              title: 'Confirm Session Deletion',
              content: 'Are you sure you want to delete the session **{ip}** from your account?',
              toast: {
                deleted: 'Session deleted.',
              },
            },
            deleteOtherSessions: {
              title: 'Confirm Session Deletion',
              content:
                'Are you sure you want to log out every session except the one you are currently using? Any other device signed into your account will have to log in again.',
              toast: {
                deleted: '{sessions} deleted.',
              },
            },
          },
        },
        shortcuts: {
          title: 'Keyboard Shortcuts',
          subtitle: 'Use these keyboard shortcuts to navigate and interact with the panel more efficiently.',
          detectedMac: 'macOS detected',
          detectedWindows: 'Windows/Linux detected',
          label: {
            disabled: 'Disabled',
            modified: 'Modified',
            recording: 'Press keys...',
          },
          button: {
            rebind: 'Rebind',
            resetAll: 'Reset All',
            copy: 'Copy All',
            paste: 'Paste',
          },
          toast: {
            imported: 'Updated {shortcuts}.',
            importedNone: 'No shortcuts were changed.',
            importErrors: 'Ignored {unknown} and {invalid}.',
            resetAll: 'All shortcuts reset to defaults.',
          },
          general: {
            title: 'General',
            undo: 'Undo the last action',
            quickActions: 'Open quick actions',
            save: 'Save the current form',
          },
          fileManager: {
            title: 'File Manager',
            selectAll: 'Select all files',
            cutFiles: 'Cut selected files',
            copyFiles: 'Copy selected files',
            duplicateFile: 'Duplicate selected file',
            pasteFiles: 'Paste files',
            searchFiles: 'Search files',
            moveUpDirectory: 'Move Up a directory',
            moveUpSelection: 'Move Up the selection',
            moveDownSelection: 'Move Down the selection',
            renameFile: 'Rename file',
            deselectAll: 'Deselect all files',
            deleteFiles: 'Delete selected files',
            closeEditorTab: 'Close the active editor tab',
            nextEditorTab: 'Next editor tab',
            previousEditorTab: 'Previous editor tab',
          },
          table: {
            title: 'Table Navigation',
            previousPage: 'Previous page',
            nextPage: 'Next page',
            firstPage: 'First page',
            lastPage: 'Last page',
            selectAll: 'Select all rows',
            deselectAll: 'Deselect all rows',
          },
          console: {
            title: 'Server Console',
            searchContent: 'Search in console output',
            previousCommand: 'Previous command in history',
            nextCommand: 'Next command in history',
          },
          serverList: {
            selectServer: 'Hold S and click to select/deselect server',
          },
        },
        sshKeys: {
          title: 'SSH Keys',
          subtitle: '{current} of {max} SSH keys used.', // plugged.host: capitalised as switched.cloud's page
          tooltip: {
            limitReached: 'You can have up to {max} SSH keys.', // plugged.host
          },
          table: {
            columns: {
              fingerprint: 'Fingerprint',
            },
          },
          modal: {
            createSshKey: {
              title: 'Create SSH Key',
              toast: {
                created: 'SSH key created.',
              },
              button: {
                uploadKeyFile: 'Upload Key File',
              },
              form: {
                publicKey: 'Public Key',
              },
            },
            editSshKey: {
              title: 'Edit SSH Key',
              toast: {
                updated: 'SSH Key updated.',
              },
            },
            importSshKeys: {
              title: 'Import SSH Keys',
              toast: {
                created: '{sshKeys} created.',
              },
            },
            deleteSshKeys: {
              title: 'Confirm SSH Key Deletion',
              content: 'Are you sure you want to delete **{sshKeys}** from your account?',
            },
            deleteSshKey: {
              title: 'Confirm SSH Key Deletion',
              content: 'Are you sure you want to delete **{name}** from your account?',
              toast: {
                removed: 'SSH key removed.',
              },
            },
          },
        },
        commandSnippets: {
          title: 'Command Snippets',
          subtitle: '{current} of {max} maximum command snippets created.',
          tooltip: {
            limitReached: 'You are limited to {max} command snippets.',
          },
          modal: {
            createCommandSnippet: {
              title: 'Create Command Snippet',
              toast: {
                created: 'Command snippet created.',
              },
            },
            editCommandSnippet: {
              title: 'Edit Command Snippet',
              toast: {
                updated: 'Command snippet updated.',
              },
            },
            deleteCommandSnippets: {
              title: 'Confirm Command Snippet Deletion',
              content: 'Are you sure you want to delete **{commandSnippets}** from your account?',
            },
            deleteCommandSnippet: {
              title: 'Confirm Command Snippet Deletion',
              content: 'Are you sure you want to delete **{name}** from your account?',
              toast: {
                removed: 'Command snippet removed.',
              },
            },
            duplicateCommandSnippet: {
              title: 'Duplicate Command Snippet',
              toast: {
                duplicated: 'Command snippet duplicated.',
              },
            },
          },
        },
        oauthLinks: {
          title: 'OAuth Links',
          button: {
            connect: 'Connect',
            connectTo: 'Connect to {provider}',
          },
          table: {
            columns: {
              providerName: 'Provider Name',
            },
          },
          modal: {
            deleteOAuthLinks: {
              title: 'Confirm OAuth Link Deletion',
              content: 'Are you sure you want to delete **{oauthLinks}** from your account?',
              alert: {
                skipped:
                  '{oauthLinks} will be skipped. Links to providers that do not allow unlinking cannot be removed.',
              },
            },
            deleteOAuthLink: {
              title: 'Confirm OAuth Link Deletion',
              content: 'Are you sure you want to delete the **{provider}** connection from your account?',
              toast: {
                removed: 'OAuth Link removed.',
              },
            },
          },
        },
        apiKeys: {
          title: 'API Keys',
          subtitle: '{current} of {max} maximum api keys created.',
          button: {
            apiDocumentation: 'API Documentation',
            copyUuid: 'Copy UUID',
          },
          tooltip: {
            limitReached: 'You are limited to {max} api keys.',
            keyStartOnly: 'Only the start of the key is shown, the full key is only visible once after (re)creation.',
          },
          table: {
            columns: {
              key: 'Key',
              permissions: 'User / Server / Admin Permissions',
              expires: 'Expires',
            },
          },
          toast: {
            enabled: 'API key enabled.',
            disabled: 'API key disabled.',
          },
          modal: {
            createApiKey: {
              title: 'Create API Key',
              toast: {
                created: 'API key created.',
              },
            },
            updateApiKey: {
              title: 'Update API Key',
              toast: {
                updated: 'API key updated.',
              },
            },
            duplicateApiKey: {
              title: 'Duplicate API Key',
              toast: {
                duplicated: 'API key duplicated.',
              },
            },
            recreateApiKey: {
              title: 'Recreate API Key',
              content:
                'Recreating an API key will generate a new key and invalidate the old one. Are you sure you want to recreate the API key **{name}**?',
              toast: {
                recreated: 'API key recreated.',
              },
            },
            deleteApiKeys: {
              title: 'Confirm API Key Deletion',
              content: 'Are you sure you want to delete **{apiKeys}** from your account?',
            },
            deleteApiKey: {
              title: 'Confirm API Key Deletion',
              content: 'Are you sure you want to delete **{name}** from your account?',
              toast: {
                removed: 'API key removed.',
              },
            },
            apiKeyToken: {
              titleCreated: 'API Key Created',
              titleRecreated: 'API Key Recreated',
              descriptionCreated:
                'Your new API key has been created. Make sure to copy it now, as it will not be shown again.',
              descriptionRecreated:
                'Your API key has been recreated. Make sure to copy the new key now, as it will not be shown again.',
            },
          },
          form: {
            allowedIps: 'Allowed IPs',
            userPermissions: 'User Permissions',
            serverPermissions: 'Server Permissions',
            adminPermissions: 'Admin Permissions',
          },
          create: {
            title: 'Create API Key',
            subtitle: 'An application is requesting an API key to be created for your account.',
            alert: {
              adminPermissions:
                'This API key requests **admin permissions**. Anyone in possession of this key will be able to perform administrative actions on this panel in your name. Only continue if you absolutely trust the requesting application.',
              callbackUrl: 'After creation, the new API key will be sent to **{url}**.',
            },
            noPermissions: 'This API key will not have any permissions.',
            keyCreated: 'Your new API key has been created. Make sure to copy it now, as it will not be shown again.',
            button: {
              goToApiKeys: 'Go to API Keys',
            },
          },
          update: {
            title: 'Update API Key',
            subtitle: 'An application is requesting changes to the permissions of one of your API keys.',
            alert: {
              replaceMode:
                'This request **replaces** the permissions of this API key. Permissions marked as removed will be revoked.',
              callbackUrl: 'After updating, you will be returned to **{url}**.',
            },
            badge: {
              added: 'Added',
              existing: 'Granted',
              removed: 'Removed',
            },
            noChanges: 'This request does not change the permissions of this API key.',
            keyUpdated: 'The permissions of your API key have been updated.',
          },
        },
        // plugged.host
        backups: {
          title: 'Backups',
          heading: 'Server backups',
          subtitle: 'Download a full copy of your server files: the newest backup of each of your servers.',
          yourServers: 'Your servers',
          copyId: 'Copy server ID',
          idCopied: 'Server ID #{id} copied!',
          backupReady: 'Backup ready',
          waiting: 'Waiting for the first copy from the node',
          starting: 'Starting…',
          downloading: 'Downloading, see your browser',
          manage: 'Manage',
          manageHint: 'Manage Server in Panel',
          backups: 'Backups',
          backupsHint: 'View in Server Backups Tab',
          noServers: 'No active servers found on this account.',
          deletedTitle: 'Deleted servers',
          deletedText:
            'These servers were deleted. Their last copy is kept until the date shown, in case that was a mistake, and then removed.',
          deletedAgo: 'Deleted {ago}',
          keptUntil: 'Kept until {date}',
        },
        // plugged.host
        store: {
          title: 'Resource Store',
          subheading: 'Spend credits on more CPU, memory and disk. What you buy is yours to keep.',
          credits: 'Credits',
          whatCreditsBuy: 'Credits buy CPU, memory and disk, kept for good.',
          balanceHint: 'Earn credits by inviting people to our Discord server or boosting it.',
          earnDiscordRewards: 'Earn Discord Rewards',
          resourcesHeading: 'Your resources',
          resourcesHint:
            'The bright part is what your servers use, the tinted part is the rest of your limit, and the bar runs to where prices get steep. The first steps are cheap; every step costs a bit more than the one before.',
          resource: {
            cpu: 'CPU',
            memory: 'Memory',
            disk: 'Disk Space',
          },
          ofLimit: 'of {limit}',
          meterLabel: '{used} in use of {limit}',
          inUse: '{used} in use',
          over: '{amount} over your limit. Shrink or delete a server to make room.',
          price: {
            rising: 'Steps get dearer on the way to {limit}, where they reach full price.',
            climbing: 'Past {limit} every step costs more, and past {soft} far more.',
            steep: 'Past {soft} every step costs far more than the last.',
          },
          creditsShort: 'cr',
          sale: {
            defaultName: 'Sale',
            until: '{percent}% off everything in the store until {date}.',
            running: '{percent}% off everything in the store.',
          },
          history: 'Credit history',
          noTransactions: 'No credit transactions yet.',
          modal: {
            title: 'Buy Resources',
            item: '+{amount} {resource}',
            content: 'Are you sure you want to purchase {item} for {cost} credits?',
            confirm: 'Buy',
          },
          toast: {
            successful: 'Purchase Successful',
            failed: 'Purchase Failed',
            bought: {
              cpu: 'Successfully upgraded your CPU limit by +{amount} for {cost} credits.',
              memory: 'Successfully upgraded your RAM limit by +{amount} for {cost} credits.',
              disk: 'Successfully upgraded your Disk limit by +{amount} for {cost} credits.',
            },
          },
          perks: {
            heading: 'Unlock more resources ({count})',
            discordLink: {
              title: 'Link Discord for {gain}',
              body: 'Connect your Discord account and join our Discord servers to raise your limits for free.',
              cta: 'Link Discord',
            },
            discordJoin: {
              title: 'Join our Discord servers for {gain}',
              body: 'Each of our Discord servers you are in adds RAM to your account, and being in all of them adds more.',
              cta: 'View servers',
            },
            discordEarn: {
              title: 'Earn {credits} credits per friend you invite',
              body: 'Invite people to our Discord with your own invite link, then spend the credits on more resources.',
              bodyBoost:
                'Invite people with your own invite link, or boost the server for {credits} credits, then spend it all on more resources.',
              cta: 'View invites',
            },
            store: {
              title: '{price} credits buys {amount} more RAM',
              body: 'You have {balance} credits. Spend them on CPU, RAM or disk space.',
              cta: 'Open store',
            },
            gain: {
              cpu: '+{amount} CPU',
              memory: '+{amount} RAM',
              disk: '+{amount} disk space',
              and: 'and',
            },
          },
        },
        tokens: {
          title: 'Tokens',
          subheading: 'Earn tokens and see where they went',
          balanceTitle: 'Balance',
          waysTitle: 'Ways to earn',
          balance: '{count} tokens',
          explainer:
            'Earn tokens by taking a survey or completing sponsored links. They pay for {app} {plus}, waking a hibernated server and subdomains.',
          saved: '{amount} tokens saved toward your next token',
          decays: 'Each link today pays a little less (the first paid {full}).',
          none: 'No way to earn tokens is set up right now.',
          provider: {
            cpx_research: 'CPX Research',
            linkvertise: 'Linkvertise',
            vylo: 'Vylo',
            cuty: 'Cuty',
            shrinkearn: 'ShrinkEarn',
            shrinkme: 'ShrinkMe',
            adfocus: 'AdFoc.us',
          },
          reward: '{count} tokens per completion',
          used: '{used} of {cap} today',
          capped: 'Come back tomorrow',
          linkUnavailable: 'Unavailable right now',
          earnWith: 'Earn with {provider}',
          // plugged.host: a survey wall (CPX Research), opened in a new tab
          takeSurvey: 'Take a survey',
          surveyReward: 'Pays what each survey shows',
          surveyConfirm: 'Tokens arrive once {provider} confirms the survey, usually within minutes.',
          surveyCapOne:
            'One survey a day pays. A survey that ends early because you don’t fit it may pay a small bonus and does not count.',
          surveyCap:
            '{cap} surveys a day pay. A survey that ends early because you don’t fit it may pay a small bonus and does not count.',
          scriptBlocked: 'The sponsored link could not load. A content blocker may be stopping it.',
          history: 'Recent activity',
          // plugged.host: the daily streak (docs/features/economy.md#daily-streak)
          streak: {
            title: 'Daily streak',
            claim: 'Claim today’s tokens',
            today: 'Day {day} · {tokens}',
            tomorrow: 'Day {day} · {tokens} · come back tomorrow for {next}',
            hint: 'Claim once a day. Missing a day starts again at day 1.',
            week: '{claimed} of this week’s 7 days claimed',
            claimed: '+{tokens} for day {day}',
          },
          // plugged.host: a double-token window
          bonus: {
            double: 'Double tokens on every link and survey',
            doubleUntil: 'Double tokens until {date}',
            more: '+{percent}% tokens on every link and survey',
            moreUntil: '+{percent}% tokens until {date}',
            survey: 'Every survey pays {percent}% more right now.',
          },
          // plugged.host: the first-week tasks
          starter: {
            title: 'Getting started',
            description: 'Each task pays once. This list goes away on {date}.',
            reward: '+{tokens}',
            claim: 'Claim',
            claimed: 'Claimed',
            toast: 'Added: +{tokens}',
            task: {
              discord: 'Link your Discord account',
              create_server: 'Create a server',
              start_server: 'Start your server',
              earn: 'Earn tokens once with a link or a survey',
            },
            go: {
              discord: 'Link Discord',
              create_server: 'Create a server',
              start_server: 'Open your servers',
              earn: 'Earn tokens',
            },
          },
          // plugged.host: referrals (docs/features/referrals.md)
          referrals: {
            title: 'Invite friends',
            howItWorks: 'When a friend signs up with your link and earns their first {threshold}, you get +{reward}.',
            link: 'Your link',
            copy: 'Copy link',
            cap: 'At most {friends} pay in any 30 days; the rest wait their turn.',
            none: 'Nobody has signed up with your link yet.',
            friends: '{friends} signed up',
            progress: '{earned} of {threshold} tokens earned',
            paid: 'Paid +{reward}',
          },
          redemption: {
            granted: 'Added: +{amount} tokens',
            settled: 'That one has already been paid out',
            expired: 'That took too long — please start again',
            no_token: 'The provider sent you back without a completion code',
            no_claim: 'No pending attempt found for your account',
            replay: 'That completion code has already been used',
            capped: "You have reached today's limit for this option",
            throttled: 'Too many attempts — please slow down',
            invalid: 'That could not be verified, so no tokens were added',
            error: 'Something went wrong. No tokens were added.',
          },
        },
        // plugged.host: the memberships, the Pelican panel's Plus page (docs/features/economy.md)
        membership: {
          title: 'Membership',
          pageTitle: '{app} {name}',
          subtitle: 'Better locations and no waiting in line. Paid by the month with tokens; nothing renews by itself.',
          subtitleAutoRenew:
            'Better locations and no waiting in line. Paid by the month with tokens; it renews only if you switch that on.',
          unavailable: '{name} is not on sale at the moment.',
          active: {
            heading: '{name} is active',
            body: 'It runs until {until}.',
          },
          bundleActive: {
            heading: '{plus} is included with your {name}',
          },
          plus: {
            pitch: 'Everything most servers need, by the month.',
            get: 'Get {name}',
          },
          plusplus: {
            pitch: 'For servers that need the most: Premium hardware and more CPU.',
            term: '{tokens}, or credits for {credits}',
            termTokens: '{tokens}',
            notSold: 'Not for sale right now.',
          },
          extendHint: 'Buying again before it ends adds to the time left.',
          days: '{days} days',
          duration: {
            day: 'a day',
            days: '{count} days',
            week: 'a week',
            twoWeeks: 'two weeks',
            weeks: '{count} weeks',
            month: 'a month',
          },
          cost: {
            tokens: '{cost} tokens',
            credits: '{cost} credits',
          },
          balance: 'You have {balance} tokens.',
          earnLink: 'Get more tokens',
          // plugged.host: an offer the balance does not cover yet leads to the Tokens page
          moreToGo: '{amount} more to go',
          sale: {
            defaultName: 'Sale',
            until: '{percent}% off every membership until {date}.',
            running: '{percent}% off every membership.',
          },
          autoRenew: {
            label: 'Renew automatically',
            description:
              'When enabled, your balance pays the current rate ({cost} today) every {days} days, up to 10 minutes before expiry. Switch off here to cancel.',
            noteOn: 'Renews by itself from your balance when it ends.',
            noteOff: "Doesn't renew by itself.",
            on: '{name} renews automatically now.',
            off: '{name} no longer renews automatically.',
          },
          gift: {
            heading: 'Gift to a friend',
            text: 'Buy a membership for someone else with your tokens. It adds to the time they have, and they see it is from you.',
            recipient: 'Username or email',
            membership: 'Membership',
            option: '{name} · {days} days · {cost}',
            submit: 'Send gift',
            left: 'Gifts left today: {count}',
            none: 'You have sent today’s gifts. Come back tomorrow.',
            modal: {
              title: 'Send Gift',
              body: 'Spend **{cost}** tokens on **{days} days** of **{name}** for **{recipient}**?',
              confirm: 'Send',
            },
            toast: '{name} sent to {recipient}.',
          },
          perks: {
            plusLocations: 'The {name} locations',
            priority: 'Priority in the start queue when a node is busy',
            noBannerAds: 'No banners or popups in the panel',
            burst: 'Each server bursts up to +{cpu}% CPU while its node has room',
            neoPlus: '{percent}% more neo (AI) usage',
            devbox: 'VS Code on your server: {cpu} vCPU, {memory} RAM, {disk} disk',
            panelAccess: 'Panel Access included',
            fasterFiles: 'Faster archives, unpacking and backups',
            fastestFiles: 'The fastest archives, unpacking and backups',
            premiumLocations: 'The {plus} and Premium locations',
            highestPriority: 'Highest priority in the start queue when a node is busy',
            noAds: 'No ads anywhere: no banners, popups, waiting screen before a start or in-game ads',
            noGameAds: 'No in-game ads',
            neoPlusplus: '{percent}% more neo (AI) usage in all',
            devboxPlusplus: 'A bigger VS Code devbox: {cpu} vCPU, {memory} RAM, {disk} disk',
            bundle: '{name} included',
          },
          compare: {
            heading: 'What you get',
            free: 'Free',
            rows: {
              locations: 'Locations',
              queue: 'Start queue on a busy node',
              gameAds: 'In-game ads (Minecraft)',
              panelAds: 'Ads in the panel',
              waitingRoom: 'Waiting screen before a start',
              cpu: 'CPU',
              files: 'Archives and backups',
              ai: 'neo (AI) usage',
              devbox: 'VS Code on your server',
              panelAccess: 'Panel access',
            },
            cells: {
              locationsFree: 'Free',
              locationsPlus: 'Free and {plus}',
              locationsPlusplus: 'Free, {plus} and Premium',
              queueFree: 'Waits in line',
              queuePlus: 'Ahead of free',
              queuePlusplus: 'At the front',
              gameAdsFree: 'A short message every hour',
              none: 'None',
              yes: 'Yes',
              no: 'No',
              cpu: 'Your allowance',
              cpuBurst: 'Your allowance, bursting +{cpu}%',
              filesFree: 'Standard',
              filesPlus: 'Faster',
              filesPlusplus: 'Fastest',
              aiFree: 'Standard',
              percent: '+{percent}%',
              devbox: '{cpu} vCPU, {memory} RAM, {disk} disk',
              panelAccessFree: 'Paid with tokens',
              included: 'Included',
            },
          },
          faq: {
            heading: 'Questions',
            renew: {
              question: 'Does a membership renew by itself?',
              answer:
                'No. {plus} and {plusplus} each run for the days you buy, and nothing renews by itself. Buying again before one ends adds to the time left. {plusplus} includes everything {plus} gives, so you never need both.',
              answerAutoRenew:
                'Only if you switch on Renew automatically for it: then it renews as it ends, at its price at the time, while your balance covers it, and you hear before it ends. Buying again before one ends adds to the time left. {plusplus} includes everything {plus} gives, so you never need both.',
            },
            expiry: {
              question: 'What happens when a membership ends?',
              answer:
                'Servers on locations it opened move to one you can still use, and your servers burst only as far as what is left allows. Buy again before it ends to keep everything.',
            },
            idle: {
              question: 'Do my servers still stop when nobody uses them?',
              answer:
                'Yes. A membership does not change that: like every server, one nobody uses is stopped after a while, then hibernated. You can start it again from its page.',
              answerDelete:
                'Yes. A membership does not change that: like every server, one nobody uses is stopped after a while, then hibernated, and deleted if it stays hibernated for a long time. You can start it again from its page until then.',
            },
            tokens: {
              question: 'How do I get tokens?',
              answer: 'On the Tokens page in the sidebar, by taking a survey or completing sponsored links.',
            },
            credits: {
              question: 'Can I pay with credits?',
              answer: '{plusplus}, yes: credits buy {duration} at a time. {plus} itself is paid with tokens.',
            },
          },
          modal: {
            title: 'Buy Membership',
            plus: 'Spend **{cost}** tokens on **{days} days** of **{name}**?',
            plusplus: {
              tokens: 'Spend **{cost}** tokens on **{days} days** of **{name}**?',
              credits: 'Spend **{cost}** credits on **{days} days** of **{name}**?',
            },
            confirm: 'Buy',
          },
          toast: {
            plus: '{name} bought.',
            plusplus: '{name} bought.',
          },
        },
        // plugged.host: the panel's own monthly price (docs/features/economy.md)
        panelAccess: {
          title: 'Panel Access',
          subtitle: 'The panel costs {tokens} tokens a month. Memberships and administrators never pay.',
          heading: '{tokens} tokens for {days} days',
          active: 'Paid until {date}.',
          inactive: 'The panel is locked until you pay.',
          exempt: 'You never pay for the panel.',
          exemptNotice: 'Your membership covers the panel.',
          disabled: 'The panel is free right now.',
          buy: 'Pay {tokens} tokens',
          earn: 'Earn tokens',
          toast: {
            bought: 'The panel is yours for {days} days.',
            failed: 'The payment did not go through.',
          },
          // plugged.host: docs/features/promos.md#offers
          offers: {
            membership: '{plus} and {plusplus} include the panel.',
            membershipLink: 'Get {name} instead',
          },
        },
        // plugged.host: docs/features/discord.md
        discord: {
          title: 'Discord Rewards',
          unlinked: {
            heading: 'Earn credits on Discord',
            headingNoCredits: 'Your invites on Discord',
            body: 'Invite friends to the {app} Discord server and boost it to earn credits: {credits} for every friend who stays. Link your Discord account to start.',
            bodyNoCredits:
              'Link your Discord account to have the friends you invite to the {app} Discord server counted.',
            link: 'Link Discord',
            linkNoprofit: 'Link Discord on Zaleris',
          },
          join: 'Join the Discord server',
          open: 'Open the Discord server',
          earned: 'Credits earned on Discord',
          linkedAs: 'Linked as {name}',
          inServer: 'In the server',
          notInServer: 'Not in the server. Join to keep earning.',
          notChecked: 'Not checked yet',
          check: 'Check for new rewards',
          tier: {
            text: 'Being in the server adds {resources} to your account.',
            cpu: '{cpu}% CPU',
            memory: '{memory} memory',
            disk: '{disk} disk',
          },
          noprofit: {
            title: 'Discord servers',
            text: 'Your Zaleris account gets the rewards for being in its Discord servers and for boosting them.',
            open: 'Open Zaleris',
          },
          invites: {
            title: 'Invite friends',
            rule: '{credits} credits for every friend who joins through your invite link and stays {hours} hours.',
            ruleHour: '{credits} credits for every friend who joins through your invite link and stays {hours} hour.',
            ruleNow: '{credits} credits for every friend who joins through your invite link.',
            notPaid: 'Every friend who joins through your invite link is counted here.',
            age: 'Their Discord account must be at least {days} days old.',
            ageDay: 'Their Discord account must be at least {days} day old.',
            paid: 'Paid',
            friendsNone: 'No friends yet',
            friend: '1 friend',
            friends: '{count} friends',
            waiting: 'Waiting',
            next: 'Next one pays {time}',
            nextSoon: 'Next one pays within a few minutes',
            waitingNone: 'Nobody waiting right now',
            left: 'Left the server',
            leftClawback: 'Credits for friends who leave are taken back.',
            leftKept: 'Friends who left no longer count.',
            tooNew: 'Did not count',
            tooNewHint: 'Their Discord account was younger than {days} days, or it was their own invite.',
            tooNewHintDay: 'Their Discord account was younger than {days} day, or it was their own invite.',
            tooNewOwn: 'It was their own invite.',
            owed: 'Owed back',
            owedHint: 'For friends who left after you were paid. Taken from your next invite rewards.',
            how: 'In the {app} Discord server, use Invite People and share that link. Everyone who joins through your own link counts for you.',
          },
          boosts: {
            title: 'Boost the server',
            boosting: 'You are boosting the server. Thank you!',
            boostingTwo: 'You are boosting the server with 2 boosts. Thank you!',
            notBoosting: 'You are not boosting the server right now.',
            levelOne: '1 boost',
            levelTwo: '2 boosts',
            levelOneCredits: '{credits} credits',
            levelTwoCredits: '{credits} more, {total} in total',
            received: 'Received',
            once: 'Each level pays once.',
          },
          history: 'Reward history',
          historyEmpty: 'No Discord rewards yet.',
          toast: {
            checked: 'Checked with Discord.',
            paid: '{credits} new credits added.',
            nothing: 'All caught up, nothing new to pay out.',
          },
        },
        // plugged.host: Account › Partners, the partner program (docs/features/partners.md)
        partners: {
          title: 'Partners',
          closed: 'Applications are closed right now.',
          promo: {
            title: 'Partner program',
            text: 'Run a Discord community for a FiveM or Minecraft server? Partners earn credits every month.',
            open: 'Open the partner program',
          },
          intro: {
            heading: 'Become a partner',
            body: 'Run a Discord community of at least {members} members for a FiveM or Minecraft server? Partner with {app} and earn up to {credits} credits every month.',
            review:
              'An administrator reviews every application. Before each monthly payment the server is checked again; if it no longer qualifies, the payment waits and you have {days} days to fix it.',
            reviewDay:
              'An administrator reviews every application. Before each monthly payment the server is checked again; if it no longer qualifies, the payment waits and you have {days} day to fix it.',
            reviewNow:
              'An administrator reviews every application. Before each monthly payment the server is checked again; if it no longer qualifies, the partnership is suspended until it does.',
          },
          requirements: {
            title: 'What your server needs',
            linked: 'Your Discord account is linked',
            linkedAs: 'Linked as {name}',
            notLinked: 'Not linked yet',
            done: 'Done',
            link: 'Link Discord',
            linkNoprofit: 'Link Discord on Zaleris',
            bot: '{bot} is in the server',
            botHint: 'It only reads the member count, your roles and the channels, so it needs no permissions.',
            addBot: 'Add {bot}',
            members: 'At least {members} members',
            membersHint: 'As Discord counts them, when you apply and before every payment.',
            admin: 'You own the server or are an administrator there',
            adminHint: 'The owner, or a role with the Administrator permission.',
            channel: 'A channel about {app}',
            channelHint: 'Visible to @everyone, with {names} in its name or topic.',
            channelLinkHint: 'Its topic also needs a link to {links}.',
            game: 'A FiveM or Minecraft community',
            gameHint: 'Its game server can be hosted anywhere. Add the ones on this panel to the application.',
          },
          problems: {
            notLinked: 'Link your Discord account first.',
            invalidLink: 'Enter a Discord invite link or a server ID.',
            unknownInvite: 'This invite does not exist or has expired. Use one that never expires.',
            botMissing: '{bot} is not in this server. Add it, then apply again.',
            tooFewMembers: 'This server has {count} members and needs at least {members}.',
            notAdmin: 'You must own this server or have a role with the Administrator permission in it.',
            channelMissing:
              'No channel about {app} was found: it needs {app} in its name or topic and must be visible to @everyone.',
            channelHidden: '{channel} is hidden from @everyone. Everyone in the server must be able to see it.',
            channelLink: 'The topic of {channel} needs a link to {links}.',
            pending: 'You already have an application waiting for review.',
            taken: 'This server is already a partner or has an application waiting.',
            cooldown: 'Your last application was not accepted. You can apply again on {date}.',
          },
          form: {
            title: 'Apply',
            server: 'Discord server',
            serverHint: 'An invite link that never expires, or the server ID.',
            game: 'Game',
            description: 'About your community',
            descriptionHint: 'What it plays, how active it is and what makes it special. 20 to 1000 characters.',
            servers: 'Servers on this panel',
            serversHint: 'Optional: up to 10 of your servers here that the community plays on.',
            submit: 'Send application',
            sent: 'Application sent. You get a notification once it is decided.',
          },
          games: {
            fivem: 'FiveM',
            minecraft: 'Minecraft',
            both: 'FiveM and Minecraft',
          },
          refusal: {
            title: 'The server does not qualify yet',
            titleServer: '{server} does not qualify yet',
          },
          status: {
            pending: 'Waiting for review',
            approved: 'Partner',
            paused: 'Paused',
            suspended: 'Suspended',
            rejected: 'Not accepted',
            revoked: 'Ended',
            withdrawn: 'Withdrawn',
          },
          partnership: {
            monthly: '{credits} credits a month',
            nextPayment: 'Next payment on {date}',
            paused: 'An administrator paused the payments.',
            pausedReason: 'An administrator paused the payments: {reason}',
            failing:
              'The last check failed, so this month’s payment is on hold. Fix it by {date} or the partnership is suspended.',
            suspended:
              'The partnership is suspended because the server no longer qualifies. Fix it and check again to resume the payments.',
            check: 'Check again',
            checkPassed: 'The server qualifies.',
            checkFailed: 'The server does not qualify yet.',
            payments: 'Payments',
            paidTotal: '{credits} credits received in total',
            paymentsEmpty: 'No payments yet.',
          },
          pending: {
            title: 'Your application is being reviewed',
            body: 'An administrator looks at {server} and decides. You get a notification.',
            withdraw: 'Withdraw application',
            withdrawn: 'Application withdrawn.',
          },
          history: {
            title: 'Earlier applications',
            reason: 'Reason: {reason}',
          },
        },
        // plugged.host: the Windows app's download page (docs/features/app.md)
        downloadApp: {
          title: 'Download app',
          subtitle: '{app} App',
          beta: 'Beta',
          version: 'Version {version}',
          download: 'Download for Windows',
          downloadLinux: 'Download for Linux',
          downloadDeb: 'Download .deb',
          linuxNote:
            'On Linux the AppImage runs on most distributions: make it executable (chmod +x) and open it. The .deb is for Debian and Ubuntu.',
          intro:
            'The native client for {app}. It talks to the panel directly, keeps the console live and opens in a fraction of the time a browser does.',
          betaNotice: 'This is a public beta. If something does not work, tell us through Support.',
          unsigned:
            'The installer is not code-signed yet, so Windows may warn about an unknown publisher. Choose More info, then Run anyway.',
          platform: 'Platform',
          size: 'Size',
          installer: 'Installer',
          featuresTitle: 'What you get',
          featureNative: 'A real native window, not a wrapped website',
          featureConsole: 'Live console and resource charts',
          featureManage: 'Files, backups, schedules and settings in the same place',
          featureSignIn: 'Signs in with Zaleris',
          releaseNotes: 'Release notes',
          unavailableTitle: 'Not available on this panel',
          unavailableText: 'This panel does not offer the desktop app.',
        },
        // plugged.host: Account › Support, support tickets (docs/features/tickets.md)
        tickets: {
          title: 'Support',
          subtitle: 'Your tickets and their replies.',
          empty: 'No tickets yet',
          emptyHint: 'Open one when you need help with your account or a server.',
          noServer: 'No server',
          create: {
            title: 'New ticket',
            subject: 'Subject',
            category: 'Category',
            server: 'Server',
            serverHint: 'Optional: one of your servers, so we have its details.',
            message: 'Message',
            messageHint: 'What happened, what you expected and what you already tried.',
            bugSteps: 'Steps to reproduce',
            bugStepsHint: 'What you clicked, in order, so we can do the same.',
            bugExpected: 'Expected result',
            bugActual: 'Actual result',
            bugEnvironment: 'Browser, device or server version',
            attachments: 'Images and files',
            attachmentsHint: 'Up to 6 files, 10 MB each: screenshots, logs, PDFs or a zip.',
            button: 'Open ticket',
          },
          category: {
            general: 'General',
            billing: 'Billing',
            technical: 'Technical',
            bug: 'Bug report',
            abuse: 'Abuse',
            other: 'Other',
          },
          status: {
            open: 'Open',
            waiting: 'Waiting for you',
            resolved: 'Resolved',
            closed: 'Closed',
          },
          table: {
            subject: 'Subject',
            status: 'Status',
            category: 'Category',
            server: 'Server',
            updated: 'Last update',
          },
          thread: {
            title: 'Ticket',
            updated: 'Last update',
            neo: 'neo',
            system: 'Panel',
            staff: 'Support',
            you: 'You',
            reply: 'Reply',
            send: 'Send reply',
            close: 'Close ticket',
            reopen: 'Reopen ticket',
            attachments: 'Attachments',
            bug: 'Bug details',
            bugSteps: 'Steps',
            bugExpected: 'Expected',
            bugActual: 'Actual',
            bugEnvironment: 'Environment',
            deleteTitle: 'Delete ticket',
            deleteBody: 'This deletes the ticket, its thread and its attachments for good.',
            thinking: 'neo is writing…',
          },
          toast: {
            created: 'Ticket opened.',
          },
        },
        // plugged.host: Account › Announcements (history, reactions, replies)
        announcements: {
          title: 'Announcements',
          empty: 'No announcements yet.',
          ended: 'Ended',
          showBanner: 'Show banner',
          replies: '{count} replies',
          staff: 'Staff',
          noReplies: 'No replies yet.',
          replyPlaceholder: 'Write a reply…',
          postReply: 'Reply',
        },
        // plugged.host: Account › Suggestions, the ideas board (docs/features/suggestions.md)
        suggestions: {
          title: 'Suggestions',
          subtitle: 'Ideas for the panel. Vote for the ones you want.',
          empty: 'No ideas yet',
          emptyHint: 'Post the first one.',
          vote: 'Vote',
          changelog: 'Shipped: {entry}',
          mergedInto: 'Merged into “{title}”.',
          deleteTitle: 'Delete idea',
          deleteBody: 'This deletes your idea, its comments and its images for good.',
          anonymous: 'Anonymous',
          viewDiscussion: 'View discussion',
          thread: {
            title: 'Suggestion',
            comments: 'Comments',
            noComments: 'No comments yet. Ask a question or add what you think.',
            addComment: 'Add a comment',
            postComment: 'Post comment',
            staff: 'Staff',
            you: 'You',
            addImages: 'Add images',
            attachmentsHint: 'Images or files, such as concept art or screenshots.',
            posted: 'Comment posted.',
            imagesAdded: 'Images added.',
          },
          create: {
            title: 'New idea',
            titleField: 'Title',
            description: 'Details',
            descriptionHint: 'Describe the idea, what it does and why it helps. Add concept art below if you have it.',
            serverType: 'Server type',
            attachments: 'Concept art and screenshots',
            attachmentsHint: 'Up to 6 files, 10 MB each: concept art, screenshots, mockups, PDFs or a zip.',
            button: 'Post idea',
          },
          serverType: {
            minecraft: 'Minecraft',
            fivem: 'FiveM',
            rust: 'Rust',
            teamspeak: 'TeamSpeak',
            other: 'Other',
          },
          status: {
            under_review: 'Under review',
            planned: 'Planned',
            in_progress: 'In progress',
            shipped: 'Shipped',
            declined: 'Declined',
            merged: 'Merged',
          },
          toast: {
            created: 'Idea posted.',
          },
        },
        devboxOpen: {
          title: 'VS Code',
          opening: 'Opening the devbox…',
          button: {
            servers: 'Your Servers',
          },
        },
        activity: {
          title: 'Activity',
        },
      },
      admin: {
        categories: {
          infrastructure: 'Infrastructure',
          eggs: 'Nests & Eggs',
          databases: 'Databases',
          storage: 'Storage',
          access: 'Users & Access',
          system: 'System',
          settings: 'Settings',
        },
        home: {
          title: 'Home',
          alert: {
            newPanelVersion:
              'A new version is available for the panel! You are currently on {current} and the latest version is {latest}. You may want to consider upgrading. [Click here]({upgradeUrl}) to view upgrade instructions.',
            extensionBuildFailed: {
              content: 'The last extension build failed.',
              link: 'View extensions',
            },
          },
          tabs: {
            overview: {
              title: 'Overview',
              page: {
                permissionDenied:
                  'You do not have permission to read the statistics that would have been here otherwise. For now, enjoy this bird.',
                card: {
                  systemOverview: 'System Overview',
                  generalStatistics: 'General Statistics',
                  backupStatistics: 'Backup Statistics',
                },
                system: {
                  memoryUsage: 'Memory Usage ({process} used by Panel)',
                  memoryValue: '{used} / {total} ({percent}%)',
                  kernelVersion: 'Kernel Version ({architecture})',
                  containerType: 'Container Type',
                  databaseVersion: 'Database Version ({size})',
                  cacheVersion: 'Cache Version',
                  cacheCalls: 'Cache Calls',
                  cacheHits: 'Cache Hits ({percent}%)',
                  cacheMisses: 'Cache Misses ({percent}%)',
                  cacheAverageLatency: 'avg. {latency}',
                  slowestCachedCall: 'Slowest Cached Call',
                  cacheBreakdown: {
                    title: 'Call Breakdown',
                    calls: 'Calls',
                    averageLatency: 'Avg. Latency',
                    localHits: 'Memory hit',
                    remoteHits: 'Redis hit',
                    coalescedWaits: 'Waited on another call',
                    misses: 'Computed',
                  },
                },
                enum: {
                  containerType: {
                    none: 'None detected',
                    official: 'Official',
                    officialAio: 'Official AIO',
                    officialHeavy: 'Official Heavy',
                    officialHeavyAio: 'Official Heavy AIO',
                  },
                },
                stats: {
                  users: 'Users',
                  servers: 'Servers',
                  locations: 'Locations',
                  nodes: 'Nodes',
                  nestEggs: 'Nest Eggs',
                  databaseHosts: 'Database Hosts',
                  backupConfigurations: 'Backup Configurations',
                  roles: 'Roles',
                },
              },
            },
            updates: {
              title: 'Updates',
              page: {
                alert: {
                  extensionUpdateErrors: 'There were errors checking for updates for some extensions.',
                },
                card: {
                  panelVersion: 'Panel Version',
                  versionHistory: 'Version History',
                  outdatedExtensions: 'Outdated Extensions',
                  outdatedNodes: 'Outdated Nodes',
                  outdatedDatabaseAgentHosts: 'Outdated Database Agent Hosts',
                },
                panelVersion:
                  'Your panel is currently running version `{current}`. The latest available version is `{latest}`.',
                button: { recheck: 'Recheck for Updates' },
                toast: { recheckComplete: 'Recheck complete.' },
                selectHistory: 'Select an update history to view.',
                historyPanel: 'Panel',
                historyExtension: 'Extension: {name}',
                extensionsUpToDate: 'All extensions are up to date.',
                extensionsOutdated: 'Some extensions are outdated or had errors when checking for updates.',
                noChangelog: 'No changelog',
                nodesUpToDate: 'Seems like all nodes are up to date. ({failed} failed to check)',
                nodesOutdatedSummary: 'Some nodes are outdated. ({outdated} outdated, {failed} failed to check)',
                databaseAgentHostsUpToDate:
                  'Seems like all database agent hosts are up to date. ({failed} failed to check)',
                databaseAgentHostsOutdatedSummary:
                  'Some database agent hosts are outdated. ({outdated} outdated, {failed} failed to check)',
                badge: { latestVersion: 'Latest {version}' },
                table: {
                  version: 'Version',
                  installed: 'Installed',
                  packageName: 'Package Name',
                  latestVersion: 'Latest Version',
                  changes: 'Changes',
                  error: 'Error',
                },
              },
            },
            health: {
              title: 'Health',
              page: {
                card: {
                  generalHealth: 'General Health',
                  extensionMigrationHealth: 'Extension Migration Health',
                  desyncNodes: 'Desync Nodes',
                  debugMode: 'Debug Mode',
                  // plugged.host
                  tasks: 'Background Tasks',
                  telemetry: 'Node Telemetry',
                },
                appliedMigrations: 'Applied Migrations ({percent}%)',
                migrationsValue: '{applied} / {total}',
                avgNtpOffset: 'Avg. NTP Offset',
                noExtensions: 'No extensions found.',
                nodesSynced:
                  'Seems like all nodes have a synced clock (within 5 seconds of panel clock). ({failed} failed to check)',
                nodesDesync:
                  "Some nodes have desync clocks (over 5 seconds off of the panel's clock). This can cause file download/console issues. ({desync} desync, {failed} failed to check)",
                debugEnabled: 'Debug mode is currently enabled.',
                debugDisabled: 'Debug mode is currently disabled.',
                debugResetNote: 'This setting will be reset to the default ({default}) when the application restarts.',
                // plugged.host
                tasksNotPrimary: 'Background tasks run on the primary instance only, and this is not it.',
                taskOk: 'OK',
                telemetryFresh: 'All {total} nodes have a recent telemetry sample.',
                telemetryStale:
                  '{stale} of {total} nodes have no telemetry sample from the last {seconds} seconds. The sampler may have stopped.',

                table: {
                  packageName: 'Package Name',
                  applied: 'Applied',
                  total: 'Total',
                  id: 'ID',
                  desync: 'Desync',
                  appliedValue: '{applied} ({percent}%)',
                  // plugged.host
                  lastRun: 'Last Run',
                  lastSample: 'Last Sample',
                },
                button: {
                  enableDebug: 'Enable Debug Mode',
                  disableDebug: 'Disable Debug Mode',
                },
                toast: {
                  debugEnabled: 'Debug mode enabled.',
                  debugDisabled: 'Debug mode disabled.',
                },
              },
            },
            // plugged.host
            capacity: {
              title: 'Capacity',
              page: {
                description:
                  'What each location can still take, and the moves of the last days. Free memory and disk count nodes with a limit only.',
                card: {
                  locations: 'Locations',
                  transfers: 'Moves',
                },
                table: {
                  nodes: 'Open Nodes',
                  memoryFree: 'Memory Free',
                  diskFree: 'Disk Free',
                  pressure: 'Load (5 min)',
                  route: 'From → To',
                  origin: 'Started By',
                },
                openNodes: '{open} of {total}',
                noTransfers: 'No moves yet.',
                attempts: '{attempts} nodes tried',
                status: {
                  queued: 'Queued',
                  running: 'Running',
                  cancelling: 'Cancelling',
                  completed: 'Completed',
                  failed: 'Failed',
                  cancelled: 'Cancelled',
                },
                origin: {
                  user: 'Player',
                  admin: 'Admin',
                  limbo: 'Limbo Restore',
                },
              },
            },
          },
        },
        settings: {
          title: 'Settings',
          groups: {
            general: 'General',
            mail: 'Mail',
            accounts: 'Accounts',
            hosting: 'Hosting',
            security: 'Security',
            economy: 'Economy',
            ads: 'Ads', // plugged.host
            ai: 'AI', // plugged.host
          },
          tabs: {
            application: {
              title: 'Application',
              page: {
                title: 'Application Settings',
                form: {
                  additionalUrls: 'Additional URLs',
                  additionalUrlsDescription:
                    'Other addresses the panel is reachable at. Logins, OAuth and self-service emails use whichever URL the request came in on; everything else uses the main URL. Security keys only work on URLs under the WebAuthn RP ID.',
                  icon: 'Icon',
                  iconLight: 'Icon (Light Mode)',
                  banner: 'Banner',
                  bannerLight: 'Banner (Light Mode)',
                  sessionCookie: 'Session Cookie',
                  sessionDurationSeconds: 'Session Duration (seconds)',
                  twoFactorRequirement: 'Two-Factor Authentication Requirement',
                  emailTwoFactorEnabled: 'Email Two-Factor',
                  emailTwoFactorEnabledDescription:
                    'Let users receive a one-time login code by email. Requires a configured mail transport.',
                  twoFactorAcceptedMethods: 'Accepted Two-Factor Methods',
                  twoFactorAcceptedMethodsDescription:
                    'Which enrolled factors count towards the two-factor requirement. Email is off by default: password resets also go through email, so it is not independent of the password.',
                  emailVerificationRequired: 'Require Email Verification',
                  emailVerificationRequiredDescription:
                    'New users must confirm their email address before they can use the panel. Requires a configured mail transport.',
                  telemetryEnabled: 'Enable Telemetry',
                  telemetryEnabledDescription:
                    'Allow Calagopus to collect limited and anonymous usage data to help improve the application.',
                  registrationEnabled: 'Enable Registration',
                  passwordLoginEnabled: 'Enable Password Login',
                  passwordLoginEnabledDescription:
                    'Let users sign in with a username and password. Turning this off leaves OAuth providers and security keys as the only way in, and also stops local registration, password resets and SFTP password authentication.',
                },
                section: {
                  general: 'General',
                  branding: 'Branding',
                  authentication: 'Authentication',
                  sessions: 'Sessions',
                  telemetry: 'Telemetry',
                },
                enum: {
                  twoFactorMethod: {
                    totp: 'Authenticator App (TOTP)',
                    securityKey: 'Security Key',
                    email: 'Email',
                  },
                  twoFactorRequirement: {
                    admins: 'Admins',
                    allUsers: 'All Users',
                    none: 'None',
                  },
                },
                button: {
                  previewTelemetry: 'Preview Telemetry',
                },
                toast: {
                  updated: 'Application settings updated.',
                },
                modal: {
                  disableTelemetry: {
                    title: 'Confirm Disabling Telemetry',
                    content:
                      'Are you sure you want to disable telemetry? Telemetry helps us improve Calagopus by providing anonymous usage data. Disabling telemetry will prevent any data from being sent.',
                  },
                  enableRegistration: {
                    title: 'Confirm Enabling Registration',
                    content:
                      'Are you sure you want to enable registration? Enabling registration allows anyone to create an account on this panel. If you do not have a captcha configured, this may be a mistake.',
                  },
                  disablePasswordLogin: {
                    title: 'Confirm Disabling Password Login',
                    content:
                      'Are you sure you want to disable password login? Everyone will need an OAuth provider or a security key to sign in, and local registration, password resets and SFTP password authentication will stop working. Make sure you can still sign in yourself before continuing.',
                  },
                  telemetryPreview: {
                    title: 'Telemetry Preview',
                  },
                },
              },
            },
            metadata: {
              title: 'Metadata',
              page: {
                title: 'Metadata Settings',
                form: {
                  description: 'Description',
                  descriptionDescription: 'Shown under the title in search results and link previews.',
                  ogImage: 'Preview Image',
                  ogImageDescription: 'Shown in link previews. Must be a PNG or JPEG, not SVG.',
                  themeColor: 'Theme Color',
                  themeColorDescription:
                    "The panel's accent: buttons, links, active items and focus rings. The swatches are the presets; blue is the theme's own. A light colour is darkened until white text on it stays readable. Also tints the browser UI on mobile and link previews.",
                  // plugged.host
                  seasonalTheme: 'Theme',
                  seasonalThemeDescription:
                    'A seasonal look over the panel: its own colours and a few drawings in the sidebar. Default turns it off and uses the theme colour again.',
                  indexable: 'Allow Search Engine Indexing',
                  twitterCard: 'Twitter Card Type',
                },
                enum: {
                  twitterCard: {
                    summary: 'Summary',
                    summaryLargeImage: 'Summary with Large Image',
                  },
                  // plugged.host
                  seasonalTheme: {
                    default: 'Default',
                    halloween: 'Halloween',
                    christmas: 'Christmas',
                    gta6: 'GTA VI',
                  },
                },
                placeholder: {
                  description: 'Manage your game servers and services with {name}.',
                },
                button: {
                  autofill: 'Autofill',
                },
                toast: {
                  updated: 'Metadata settings updated.',
                },
              },
            },
            storage: {
              title: 'Storage',
              page: {
                title: 'Storage Settings',
                form: {
                  driver: 'Driver',
                },
                enum: {
                  driver: {
                    filesystem: 'Filesystem',
                    s3: 'S3',
                  },
                },
                toast: {
                  updated: 'Storage settings updated.',
                },
                modal: {
                  changeStorageType: {
                    title: 'Confirm Changing Storage Type',
                    content:
                      'Are you sure you want to change the storage type? Changing the storage type will cause the application to look for assets (e.g. profile pictures) in a different location, which may result in missing assets if they are not moved to the new location manually.',
                  },
                },
                s3: {
                  alert: {
                    permissionsTitle: 'Note on Permissions',
                    permissionsIntro:
                      'To ensure that the storage backend works correctly, please make sure the following subdirectories are publicly accessible over the "Public URL" you provided:',
                    permissionsAssets: 'This is where all admin assets (e.g., icons) will be stored.',
                    permissionsAvatars: 'This is where all user avatars will be stored.',
                    permissionsPublicData: 'This is where extensions can store public data (e.g., images).',
                  },
                  form: {
                    pathStyle: 'Using path-style URLs',
                  },
                },
              },
            },
            mail: {
              title: 'Mail',
              page: {
                title: 'Email Settings',
                enum: {
                  provider: {
                    none: 'None',
                    smtp: 'SMTP',
                    sendmail: 'Sendmail Command',
                    filesystem: 'Filesystem',
                  },
                  tlsMode: {
                    none: 'None',
                    startTls: 'STARTTLS',
                    implicitTls: 'Implicit TLS',
                  },
                },
                toast: {
                  updated: 'Email settings updated.',
                },
                tooltip: {
                  noProvider: 'Save an email provider before sending a test email.',
                },
                modal: {
                  sendTestEmail: {
                    title: 'Send Test Email',
                    toast: {
                      sent: 'Test email has been sent successfully.',
                    },
                  },
                },
                smtp: {
                  form: {
                    tlsMode: 'TLS Mode',
                    skipCertValidation: 'Skip Certificate Validation',
                    heloDomain: 'HELO/EHLO Domain',
                    heloDomainDescription:
                      'Domain sent in the HELO/EHLO greeting. Some providers, such as Google Workspace, reject the default.',
                  },
                },
              },
            },
            mailTemplates: {
              title: 'Mail Templates',
              page: {
                title: 'Email Template Settings',
                sidebar: {
                  templates: 'Templates',
                  globalVariables: 'Global Variables',
                  availableVariables: 'Available Variables',
                },
                alert: {
                  syntaxBefore: 'Templates use the',
                  syntaxLink: 'MiniJinja',
                  syntaxMiddle: 'templating syntax. Variables are referenced with',
                  syntaxAnd: 'and control structures like',
                  syntaxOr: 'and',
                  syntaxAfter: 'are supported.',
                  variablesBefore: 'Text fragments are referenced with',
                  variablesAfter:
                    'and are translated per language in the Variables section, so a template only needs one layout for every language a user can pick.',
                },
                variables: {
                  title: 'Variables',
                  description: 'Text fragments this template references as',
                  globalDescription: 'Text fragments every template can reference as',
                  descriptionAfter:
                    'Fragments are MiniJinja snippets with access to the same variables as the template. An empty field uses the default shown in it; languages without a value fall back to the English value, then to the built-in translation.',
                  custom: 'Custom',
                  add: 'Add Variable',
                  empty: 'No variables defined.',
                  error: {
                    valueRequired: 'Custom variables need an English value.',
                  },
                  toast: {
                    saved: 'Email variable saved.',
                    created: 'Email variable created.',
                    reset: 'Email variable reset to default.',
                    deleted: 'Email variable deleted.',
                  },
                  modal: {
                    create: {
                      title: 'Create Variable',
                      nameDescription: 'Lowercase letters, digits and underscores, starting with a letter.',
                      valueDescription: 'The English value. Translations can be added after creating the variable.',
                    },
                    reset: {
                      title: 'Reset to default',
                      content:
                        'This will discard your custom values for **{name}** in every language and restore the built-in defaults. This cannot be undone.',
                    },
                    delete: {
                      title: 'Delete Variable',
                      content:
                        'This will delete the custom variable **{name}** in every language. Templates referencing it will render nothing in its place. This cannot be undone.',
                    },
                  },
                },
                form: {
                  subject: 'Subject',
                },
                toast: {
                  saved: 'Email template saved.',
                  reset: 'Email template reset to default.',
                },
                modal: {
                  reset: {
                    title: 'Reset to default',
                    content:
                      'This will discard your custom template for **{identifier}** and restore the built-in default. This cannot be undone.',
                  },
                },
              },
            },
            captcha: {
              title: 'Captcha',
              page: {
                title: 'Captcha Settings',
                toast: {
                  updated: 'Captcha settings updated.',
                },
                cap: {
                  form: {
                    apiUrl: 'Instance URL',
                    apiUrlDescription: 'Public URL of your Cap Standalone instance, without the site key.',
                  },
                },
                recaptcha: {
                  form: {
                    v3: 'V3',
                    threshold: 'Score threshold',
                    thresholdDescription:
                      'Minimum score required to pass verification, from 0 to 1. Higher values are stricter. Default: 0.5.',
                  },
                },
              },
            },
            // plugged.host
            noprofit: {
              title: 'Zaleris',
              page: {
                title: 'Zaleris Settings',
                form: {
                  enabled: 'Sign in with Zaleris',
                  enabledDescription:
                    "Everyone signs in at Zaleris. Registration is off, password sign-in is left to admins without a Zaleris account, and the panel's own OAuth providers and security keys are off.",
                  accountsUrl: 'Accounts URL',
                  ssoClient: 'Sign-in Client',
                  ssoClientDescription: 'The client Zaleris knows this panel as.',
                  ssoSecret: 'Sign-in Secret',
                  apiSecret: 'API Secret',
                  neoSecret: 'neo Gateway Secret',
                  neoSecretDescription:
                    "The secret of Zaleris's neo gateway (its NEO_GATEWAY_SECRET). With it, neo runs on Zaleris's neo gateway, with its models and limits, instead of the models in Settings › AI › neo.",
                  clearNeoSecret: 'Remove the Stored neo Secret',
                  clearNeoSecretDescription: 'neo then runs on the models in Settings › AI › neo again.',
                  secretStored: 'A secret is stored. Type a new one to replace it.',
                  secretMissing: 'Not set. At least 32 characters.',
                  adminsOnly: 'Admins Only',
                  adminsOnlyDescription: 'Only Zaleris admins may sign in.',
                  linkByUsername: 'Link by Username',
                  linkByUsernameDescription:
                    'A first sign-in takes over the unlinked panel user with the same username instead of refusing it.',
                  deletedAccountDays: 'Delete Gone Accounts After (Days)',
                  deletedAccountDaysDescription:
                    'When Zaleris no longer has an account (deleted there without reaching this panel), its user and servers are suspended, then deleted after this many days. 0: never.',
                  ssoAudience: 'Token Audience',
                  ssoAudienceDescription: 'Empty: the sign-in client followed by ":sso".',
                  ssoCallbackUrl: 'Callback URL',
                  ssoCallbackUrlDescription: 'Empty: the panel URL followed by /api/auth/noprofit/callback.',
                },
                toast: {
                  updated: 'Zaleris settings updated.',
                },
              },
            },
            webauthn: {
              title: 'Webauthn',
              page: {
                title: 'Webauthn Settings',
                form: {
                  enabled: 'Enable Security Keys',
                  enabledDescription:
                    'Allow users to register and sign in with security keys. Existing keys are kept and remain visible, but cannot be used to sign in while this is off.',
                  allowDiscoverable: 'Allow Usernameless Login',
                  allowDiscoverableDescription:
                    'Let users store passkeys on their device and pick one from a list instead of typing a username.',
                  rpId: 'RP Id',
                  rpOrigin: 'RP Origin',
                  authenticationTimeoutSeconds: 'Authentication Timeout (seconds)',
                  registrationTimeoutSeconds: 'Registration Timeout (seconds)',
                },
                button: {
                  autofill: 'Autofill',
                },
                toast: {
                  updated: 'Webauthn settings updated.',
                  ipNotAllowed: 'Cannot use WebAuthn on an IP address.',
                },
                modal: {
                  changeRpId: {
                    title: 'Confirm Changing RP Id',
                    content:
                      'Are you sure you want to change the RP Id? Changing the RP Id will break all existing Webauthn credentials and require users to re-register their devices. This can have significant consequences, so please make sure you understand the implications before proceeding.',
                  },
                },
              },
            },
            server: {
              title: 'Server',
              page: {
                title: 'Server Settings',
                form: {
                  maxFileManagerViewSize: 'Max File Manager View Size',
                  maxScheduleStepCount: 'Max Schedule Steps',
                  maxFirewallRuleCount: 'Max Firewall Rules',
                  maxFirewallRuleSourceCount: 'Max Firewall Rule Sources',
                  maxTunnelConnectionCount: 'Max Private Connections per Server',
                  maxTunnelPortCount: 'Max Private Ports per Server',
                  maxFileManagerContentSearchSize: 'Max File Manager Content Search Size',
                  maxFileManagerSearchResults: 'Max File Manager Search Results',
                  maxSubuserCount: 'Max Subuser Count',
                  maxBackupGroupCount: 'Max Backup Groups per Server',
                  maxDatabaseInstanceDatabaseCount: 'Max Databases per Database Instance',
                  maxDatabaseInstanceUserCount: 'Max Users per Database Instance',
                  allowOverwritingCustomDockerImage: 'Allow Overwriting Custom Docker Image',
                  allowOverwritingCustomDockerImageDescription:
                    'If enabled, users will be able to overwrite the Docker image specified in the server configuration using the Eggs list, even if an admin has set a custom Docker image.',
                  allowViewingInstallationLogs: 'Allow Viewing Installation Logs',
                  allowViewingInstallationLogsDescription:
                    'If enabled, users with console read permissions will also be able to view installation logs via the websocket connection. If disabled, installation logs will only be available for admins.',
                  allowAcknowledgingInstallationFailure: 'Allow Acknowledging Installation Failure',
                  allowAcknowledgingInstallationFailureDescription:
                    'If enabled, users will be able to acknowledge installation failures for servers that are in the "Install Failed" state, allowing them to attempt to start the server instead of having to wait for an admin. If disabled, only admins will be able to acknowledge installation failures.',
                  allowViewingTransferProgress: 'Allow Viewing Transfer Progress',
                  allowViewingTransferProgressDescription:
                    'If enabled, users with console read permissions will also be able to view transfer progress logs via the websocket connection. If disabled, transfer progress logs will only be available for admins.',
                  trashRetention: 'Trash Retention',
                  trashRetentionDescription:
                    'How long deleted files stay in a server trash before they are removed permanently. Set to 0 to disable the trash. Files in the trash count towards the server disk limit. Each server can use its own trash settings instead.',
                  trashUsageThreshold: 'Clear Trash at Disk Usage',
                  trashUsageThresholdDescription:
                    'Clear the oldest trash entries once a server reaches this percentage of its disk limit. Set to 0 to only clear the trash when a write would exceed the limit.',
                  allowChangingTrashSettings: 'Allow Changing Trash Settings',
                  allowChangingTrashSettingsDescription:
                    'If enabled, users will be able to set custom trash settings for their servers. If disabled, only admins can change them. Custom settings already set on a server stay in effect.',
                  containerPrelude: 'Container Prelude',
                  containerPreludeDescription:
                    'The terminal prelude used for some status-related messages in the server console.',
                },
                section: {
                  fileManager: 'File Manager',
                  limits: 'Limits',
                  networking: 'Networking',
                  databaseInstances: 'Database Instances',
                  lifecycle: 'Console & Lifecycle',
                  trash: 'Trash',
                },
                toast: {
                  updated: 'Server settings updated.',
                },
              },
            },
            user: {
              title: 'User',
              page: {
                title: 'User Settings',
                form: {
                  maxServerGroupCount: 'Max Server Groups',
                  maxApiKeyCount: 'Max API Keys',
                  maxCommandSnippetCount: 'Max Command Snippets',
                  maxSecurityKeyCount: 'Max Security Keys',
                  maxSshKeyCount: 'Max SSH Keys',
                  maxSettingsCount: 'Max Synced Settings',
                  maxSettingsValueBytes: 'Max Synced Setting Size (bytes)',
                  allowChangingLanguage: 'Allow Changing Language',
                  allowChangingLanguageDescription:
                    'If enabled, users will be able to change their language preferences.',
                  allowChangingAvatar: 'Allow Changing Avatar',
                  allowChangingAvatarDescription: 'If enabled, users will be able to upload and remove their avatar.',
                },
                section: {
                  limits: 'Limits',
                  permissions: 'Permissions',
                },
                routeOrder: {
                  title: 'Client Route Order',
                },
                toast: {
                  updated: 'User settings updated.',
                },
              },
            },
            activity: {
              title: 'Activity',
              page: {
                title: 'Activity Settings',
                form: {
                  adminLogRetentionDays: 'Admin Activity Retention Days',
                  userLogRetentionDays: 'User Activity Retention Days',
                  serverLogRetentionDays: 'Server Activity Retention Days',
                  adminLogRetentionCount: 'Admin Activity Retention Count',
                  userLogRetentionCount: 'User Activity Retention Count',
                  serverLogRetentionCount: 'Server Activity Retention Count',
                  serverLogAdminActivity: 'Log Server Admin Activity',
                  serverLogAdminActivityDescription:
                    "Enable or disable logging of admin activity on servers where the admin isn't an owner or subuser.",
                  serverLogScheduleActivity: 'Log Server Schedule Activity',
                  serverLogScheduleActivityDescription:
                    'Enable or disable logging of activity done by server schedules.',
                  serverHideActivityIps: 'Hide Server Activity IPs',
                  serverHideActivityIpsDescription:
                    'Hide IP addresses in server activity logs, even from the server owner. Users always see the IP addresses of their own activity.',
                },
                enum: {
                  serverHideActivityIps: {
                    admins: 'Admins',
                    allUsers: 'All Users',
                    none: 'None',
                  },
                },
                toast: {
                  updated: 'Activity settings updated.',
                },
              },
            },
            ratelimits: {
              title: 'Ratelimits',
              page: {
                title: 'Ratelimit Settings',
                form: {
                  hits: 'Hits',
                  hitsDescription: 'Maximum number of requests allowed per window.',
                  windowSeconds: 'Window',
                  windowSecondsDescription: 'Window duration in seconds.',
                },
                exemptions: {
                  title: 'Exemptions',
                  form: {
                    exemptIps: 'Exempt IPs',
                    exemptIpsDescription:
                      'IP addresses or CIDR ranges that skip the client and remote ratelimits. Login and per-server limits still apply.',
                    exemptApiKeys: 'Exempt API Keys',
                    exemptApiKeysDescription:
                      'UUIDs of API keys that skip the client ratelimit. Users can copy the UUID from the context menu of their API keys. Deleted keys are removed automatically.',
                  },
                },
                toast: {
                  updated: 'Rate limit settings updated.',
                },
              },
            },
            // plugged.host
            status: {
              title: 'Status Page',
              page: {
                title: 'Status Page Settings',
                form: {
                  enabled: 'Enable the Status Page',
                  enabledDescription:
                    'Checks the website, the panel and every node each minute and publishes the results at /data/*.json and /data/feed.xml for a status page.',
                  siteUrl: 'Website URL',
                  siteUrlDescription:
                    'Checked each minute; any 2xx answer counts as up. Empty: the website is not listed.',
                  panelUrl: 'Panel URL',
                  panelUrlDescription:
                    "Checked each minute, for example the panel's /api/settings. Empty: the panel is not listed.",
                  pageUrl: 'Status Page URL',
                  pageUrlDescription: 'Where the status page is, linked from the feed.',
                  cpuThreshold: 'CPU Threshold',
                  cpuThresholdDescription:
                    'A node at or above this CPU use for five checks in a row is shown as degraded.',
                  historyDays: 'History',
                  historyDaysDescription: 'Days of daily uptime kept. The status page shows up to 90.',
                  siteHost: 'Website Host Header',
                  siteHostDescription: 'Sent with the website check when its URL is an address instead of a host name.',
                },
                toast: {
                  updated: 'Status page settings updated.',
                },
              },
            },
            // plugged.host
            abuse: {
              title: 'Abuse',
              page: {
                title: 'Abuse Protection Settings',
                form: {
                  mode: 'Mode',
                  modeDescription:
                    'Suspend: a critical finding suspends the server. Report only: findings are recorded and alerted, nothing is suspended. Off: nothing is checked.',
                  modeSuspend: 'Suspend',
                  modeReport: 'Report only',
                  modeOff: 'Off',
                  deleteAfterHours: 'Delete After (Hours)',
                  deleteAfterHoursDescription:
                    'Hours after an abuse suspension until the server is deleted, unless it is unsuspended or a finding on it is dismissed first. 0 never deletes.',
                  alertWebhook: 'Alert Webhook',
                  alertWebhookDescription:
                    'A Discord webhook URL for suspensions, deletions and new critical findings. Empty: no alerts.',
                  alertWebhookStored: 'A webhook is stored. Leave this empty to keep it.',
                  cpuPercent: 'CPU Threshold',
                  cpuPercentDescription:
                    'Percent of its CPU limit a server must hold to have its console read and, after the minutes below, the full check.',
                  neoSlot: 'Neo provider slot',
                  neoSlotDescription:
                    '0 disables AI review. Slots 1–6 send finding categories, sources and hit counts. In Suspend mode, Neo can suspend only for repeated flood alerts plus Telegram attack indicators in files.',
                  cpuMinutes: 'CPU Minutes',
                  cpuMinutesDescription:
                    'Minutes at the threshold before the full check runs. Full CPU alone never suspends.',
                  standingLimitedAt: 'Limited From (Suspensions)',
                  standingLimitedAtDescription:
                    "Every abuse suspension is a strike on the server's owner; one is a warning. From this many, the account cannot create servers for the days below after its latest one. With Zaleris connected, its standing is used instead of these settings.",
                  standingLimitedDays: 'Limited For (Days)',
                  standingLimitedDaysDescription:
                    'Days after the latest suspension a limited account cannot create servers.',
                  standingVeryLimitedAt: 'Very Limited From (Suspensions)',
                  standingVeryLimitedAtDescription: 'From this many suspensions the account is very limited.',
                  standingVeryLimitedDays: 'Very Limited For (Days)',
                  standingVeryLimitedDaysDescription:
                    'Days after the latest suspension a very limited account cannot create servers.',
                  standingSuspendedAt: 'Suspended From (Suspensions)',
                  standingSuspendedAtDescription:
                    'From this many suspensions the account cannot create servers at all.',
                },
                button: {
                  removeWebhook: 'Remove Webhook',
                },
                toast: {
                  updated: 'Abuse settings updated.',
                  webhookRemoved: 'Alert webhook removed.',
                },
              },
            },
            // plugged.host
            games: {
              title: 'Games',
              page: {
                title: 'Game Settings',
                form: {
                  createEnabled: 'Players Create Servers',
                  createEnabledDescription:
                    'Players can create servers themselves from the games, locations and plans offered, within their allowance.',
                  sortByPopularity: 'Most Played Games First',
                  sortByPopularityDescription:
                    'The create page lists the games that run the most servers first; games with as many keep the catalog order. Off: the catalog order.',
                  allowResizing: 'Players Resize Servers',
                  allowResizingDescription:
                    "Owners can change their servers' CPU, memory and disk within their allowance, from the server settings.",
                  allowDeleting: 'Players Delete Servers',
                  allowDeletingDescription: 'Players can delete the servers they own from the server settings.',
                  maxServers: 'Servers per Account',
                  maxServersDescription: 'How many servers an account may have. 0 is no limit.',
                  transfers: 'Moving Servers',
                  transferEnabled: 'Players Move Servers',
                  transferEnabledDescription:
                    'Owners can move their servers to another location, or to another node of the same one, from the Transfer page.',
                  transferCooldownHours: 'Hours Between Moves',
                  transferCooldownHoursDescription:
                    'How long a server waits after a move before its owner can move it again. 0 is no wait.',
                  transferAttempts: 'Nodes Tried per Move',
                  transferAttemptsDescription:
                    'When a move fails, it is tried again on another node until this many nodes were tried.',
                  transferParallel: 'Moves at Once per Node',
                  transferParallelDescription:
                    'How many queued moves (from Lighten Load) leave one node at the same time.',
                  transferStallMinutes: 'Minutes Without Progress',
                  transferStallMinutesDescription:
                    'A move whose copy makes no progress for this long, or that the old node no longer knows, is cancelled and counts as a failed try.',
                  transferFinalizeMinutes: 'Minutes to Finish',
                  transferFinalizeMinutesDescription:
                    'How long the new node may take to confirm a copy that was sent completely before the move is cancelled and counts as a failed try.',
                  limits: 'Every New Server',
                  limitAllocations: 'Allocations',
                  limitDatabases: 'Databases',
                  limitBackups: 'Backups',
                  limitSchedules: 'Schedules',
                  allowance: 'Allowance per Account',
                  allowanceCpu: 'CPU (%)',
                  allowanceDescription:
                    'What all servers of an account may use together. 0 puts no limit on that resource. Lowering it shrinks the servers of accounts that are then over it, evenly.',
                  allowanceNoprofit:
                    'Zaleris is connected: every account gets its plan from there, these values are not used.',
                  dedicatedName: 'Paid Plans Name',
                  dedicatedNameDescription:
                    "What players see paid servers on dedicated plans called (Admin › Paid Plans). Empty: the panel's name and Paid.",
                  catalog: 'Games',
                },
                catalog: {
                  description:
                    'The games players can pick, in this order. Without a software variable or variants, a server runs what its egg sets up. The ports come from the egg configurations (Admin › Egg Configurations); without one, any free allocation of the node is used.',
                  egg: 'Egg',
                  eggPlaceholder: 'Pick an egg',
                  removeGame: 'Remove Game',
                  name: 'Name',
                  namePlaceholder: "The egg's name",
                  icon: 'Icon',
                  iconDescription:
                    "A link to the picture on the game's card on the create page (https://… or /…). Without one the card shows a gamepad.",
                  variable: 'Software Variable',
                  variableDescription: 'The egg variable the chosen software is written to.',
                  variants: 'Software',
                  noVariants: 'No choices: the egg decides.',
                  variantValue: 'Value',
                  variantLabel: 'Label',
                  variantDescription: 'Description',
                  variantDescriptionHelp: "Shown under the software choice on a server's Settings › Version.",
                  variantStartup: 'Startup Command',
                  variantImage: 'Image',
                  eggDefault: "The egg's default",
                  addVariant: 'Add Software',
                  addGame: 'Add Game',
                },
                toast: {
                  updated: 'Game settings updated.',
                },
              },
            },
            // plugged.host
            minecraft: {
              title: 'Minecraft',
              page: {
                title: 'Minecraft',
                form: {
                  curseforgeKey: 'CurseForge API Key',
                  curseforgeKeyStored: 'A key is stored. Leave this empty to keep it.',
                  curseforgeKeyMissing:
                    'Without a key, CurseForge is not offered as a source and jars are not matched against it. Keys come from console.curseforge.com.',
                  spigot: 'SpigotMC',
                  spigotDescription: 'Offer SpigotMC (through Spiget) as a source of plugins on Paper servers.',
                  userAgent: 'User Agent',
                  userAgentDescription:
                    "Sent to Modrinth, CurseForge, SpigotMC and the loaders' APIs, which ask for one that names the panel. Empty: the panel's name and URL.",
                  logCheck: 'Log Check',
                  logCheckDescription:
                    "Check Minecraft servers' latest log on mclo.gs and show the problems it finds above the console. Secrets are masked before the log is sent.",
                },
                toast: {
                  updated: 'Minecraft settings updated.',
                },
              },
            },
            fivem: {
              title: 'FiveM',
              page: {
                title: 'FiveM',
                form: {
                  image: 'Image',
                  imageDescription:
                    "The Docker image FiveM and RedM servers run on. Its fivem-runtime installs the FXServer build each server's variables ask for at every start; the Artifacts page sets them. Empty leaves servers on their egg's image, and the Artifacts page only shows what is installed.",
                  enhanced: 'FiveM for GTAV Enhanced',
                  enhancedDescription:
                    "Let players switch their servers to the Enhanced edition. Its txAdmin needs io_uring, which Docker's default seccomp profile forbids: turn this on once the nodes allow it. Switching back to Legacy is always possible.",
                },
                toast: {
                  updated: 'FiveM settings updated.',
                },
              },
            },
            subdomains: {
              title: 'Subdomains',
              page: {
                title: 'Subdomains',
                form: {
                  enabled: 'Subdomains',
                  enabledDescription:
                    'Servers get a Subdomains page where players add names like play.example.com under the domains of Admin › Domains.',
                  cloudflareToken: 'Cloudflare API Token',
                  cloudflareTokenStored:
                    'A token is stored. Leave this empty to keep it, or type a new one to replace it.',
                  cloudflareTokenMissing:
                    'No token yet. It needs Zone › Zone › Read and Zone › DNS › Edit on the domains.',
                  defaultLimit: 'Subdomains per Server',
                  defaultLimitDescription: 'Unless a server has its own limit (Admin › Servers › Subdomains).',
                  costs: 'Token Deposit',
                  costsDescription:
                    "While tokens are on, the server owner pays these for a server's first, second, third and every further subdomain, and gets them back when it is deleted. 0 is free.",
                  costFirst: 'First Subdomain',
                  costSecond: 'Second Subdomain',
                  costThird: 'Third Subdomain',
                  costMore: 'Every Further Subdomain',
                  blockedNames: 'Blocked Names',
                  blockedNamesDescription:
                    'Names nobody may take, besides the built-in ones (www, panel, mail and the like). Comma separated; * matches anything, so test* blocks every name starting with test.',
                },
                toast: {
                  updated: 'Subdomain settings saved.',
                },
              },
            },
            // plugged.host: docs/features/discord.md
            discord: {
              title: 'Discord',
              page: {
                title: 'Discord',
                form: {
                  enabled: 'Discord',
                  enabledDescription:
                    'Players get a Discord Rewards page, and everything below applies. Needs the server ID.',
                  guildId: 'Server ID',
                  guildIdDescription:
                    'The Discord server (guild) ID: turn on Developer Mode in Discord, then right-click the server › Copy Server ID.',
                  botToken: 'Bot Token',
                  botTokenDescription:
                    'A bot in the server with the Server Members intent on (Developer Portal › Bot), and Manage Server and Manage Roles for the invites and the two-boost role.',
                  tokenStored: 'A token is stored. Leave this empty to keep it, or type a new one to replace it.',
                  tokenMissing: 'No token yet.',
                  inviteUrl: 'Invite Link',
                  inviteUrlDescription:
                    'Where players join the server (https://discord.gg/…). Empty hides every invite link and button.',
                  oauthProvider: 'Discord Sign-in',
                  oauthProviderDescription:
                    "The OAuth provider (Admin › OAuth Providers) that signs in with Discord: a player's Discord account is the one they link through it. Not used while Zaleris is connected.",
                  oauthProviderPlaceholder: 'Choose the provider',
                  tier: 'Discord Tier',
                  tierDescription:
                    'Added to the allowance of everyone in the server, where the allowance has a limit (without Zaleris; with it, its plans do this). CPU in % (100 is one thread), memory and disk in MiB. 0 adds nothing.',
                  tierCpu: 'CPU',
                  tierMemory: 'Memory',
                  tierDisk: 'Disk',
                  invites: 'Invite Rewards',
                  creditsPerInvite: 'Credits per Invite',
                  creditsPerInviteDescription:
                    "For every member who joins through someone's invite and stays. Paid while credits are on, without Zaleris.",
                  minAccountAgeDays: 'Minimum Account Age',
                  minAccountAgeDaysDescription:
                    'Days. A Discord account younger than this when it joins pays nothing (against alts).',
                  inviteMaturityHours: 'Hold',
                  inviteMaturityHoursDescription:
                    'Hours a reward is held; a member who leaves before then pays nothing. 0 pays at once.',
                  inviteClawback: 'Take Back',
                  inviteClawbackDescription:
                    "A paid invite whose member leaves later is taken back: from the balance, and what that cannot cover from the inviter's next invite rewards.",
                  boosts: 'Boost Rewards',
                  boostOneCredits: 'One Boost',
                  boostTwoCredits: 'Two Boosts',
                  boostTwoCreditsDescription: 'In all, with the first. Each level pays once per account.',
                  boostTwoRoleId: 'Two-Boost Role ID',
                  boostTwoRoleIdDescription:
                    'Discord does not say how often a member boosts: members with this role count as two boosts, and /setboost gives and takes it. Empty: two boosts only through /setboost.',
                  subdomains: 'Subdomains',
                  subdomainsRequireLink: 'Linked Discord Required',
                  subdomainsRequireLinkDescription:
                    "A server's owner needs a linked Discord account for new subdomains. Existing ones stay.",
                  subdomainsRequireMember: 'Server Membership Required',
                  subdomainsRequireMemberDescription:
                    "A server's owner needs to be in the Discord server for new subdomains. Needs the bot token.",
                  bots: 'Bots',
                  rewardsBotEnabled: 'Invite and Boost Bot',
                  rewardsBotEnabledDescription:
                    'On the bot token: records who joined through whose invite and answers /invites, /topinvites and /setboost (administrators only). Off: nothing connects to Discord.',
                  assistantBotEnabled: 'Assistant Bot',
                  assistantBotEnabledDescription:
                    'On its own token. neo on Discord runs on it (Settings › AI › neo on Discord).',
                  assistantBotToken: 'Assistant Bot Token',
                  moderationBotEnabled: 'Moderation Bot',
                  moderationBotEnabledDescription: 'On its own token. rux runs on it (Settings › Accounts › rux).',
                  moderationBotToken: 'Moderation Bot Token',
                },
                status: {
                  title: 'Bot Status',
                  none: 'No bot is connected. Bots run on the primary instance only, a few seconds after they are turned on.',
                  bot: {
                    rewards: 'Invite and boost bot',
                    assistant: 'Assistant bot',
                    moderation: 'Moderation bot',
                  },
                  ready: 'connected as {name}',
                  connecting: 'connecting',
                  refused: 'refused by Discord, tried again in an hour or when its settings change',
                  reason: {
                    token: 'the token is wrong',
                    intents: 'the intents are not allowed',
                    closed: 'Discord closed the connection',
                    members_intent: 'Server Members intent off: joins and leaves are missed',
                  },
                },
                toast: {
                  updated: 'Discord settings saved.',
                },
              },
            },
            // plugged.host: docs/features/rux.md
            rux: {
              title: 'rux',
              page: {
                title: 'rux',
                status: {
                  notRunning: 'rux is not running',
                  blocker: {
                    discord_off: 'The Discord tab is off or names no server.',
                    bot_off: "The Discord tab's moderation bot is off.",
                    no_token: "The Discord tab's moderation bot has no token.",
                    no_server: 'No Discord server id (here or on the Discord tab).',
                    switched_off: 'rux is switched off on Zaleris (Admin › rux).',
                    no_accounts:
                      "Nobody can be told an admin: without Zaleris, Discord accounts are linked through the Discord tab's sign-in provider, and none is set.",
                    no_ai: "rux has no AI providers (neo's: set one up in neo's settings): rux cannot think.",
                  },
                  starting: 'rux is starting',
                  startingDescription:
                    'The moderation bot connects on the primary instance a few seconds after it is turned on. If this stays, see the panel log.',
                  refused: 'Discord refused rux',
                  reason: {
                    token: 'The token is wrong or was reset: put the new one on the Discord tab.',
                    intents:
                      'The intents are not allowed: turn on "Message Content Intent" under Discord Developer Portal › your application › Bot.',
                    closed: 'Discord closed the connection; it is tried again when the settings change.',
                  },
                  noContent: 'rux is online without the Message Content intent',
                  noContentDescription:
                    'DMs and @mentions work. Standing rules, watched channels and "hey rux" do not: turn on "Message Content Intent" under Discord Developer Portal › your application › Bot.',
                  online: 'rux is online',
                  onlineDescription: 'Connected as {name}',
                  invites: 'Add it to its servers:',
                  invite: 'Invite link',
                },
                managed: {
                  title: 'Set up on {by}',
                  description:
                    "rux's settings are kept on {by} (Admin › rux) and shown here read-only. rux takes up a change there within a minute.",
                  fetched: 'Last fetched',
                  open: 'Open Admin › rux on {by}',
                },
                form: {
                  bot: 'Bot',
                  botDescription:
                    'rux takes orders from Discord accounts linked to {admins} (and moderation orders from members of the roles they make moderators), by DM, @mention or "hey rux". Its switch and token are the moderation bot\'s, on the Discord tab.',
                  adminsNoprofit: 'a Zaleris admin',
                  adminsPanel: 'an admin of this panel (one who linked Discord)',
                  name: 'Name',
                  nameDescription:
                    'What members call it ("hey rux") and what it calls itself. Letters, digits, dashes and underscores.',
                  guildId: 'Main Discord Server ID',
                  guildIdDescription:
                    "Defaults to the Discord tab's server. DMs to rux act on it until an admin picks another server.",
                  timezone: 'Time Zone',
                  timezoneDescription: 'Every time rux reads or writes is in this zone.',
                  locale: 'Language',
                  localeDescription: 'The language rux posts in.',
                  messagesPerMinute: 'Orders per Minute',
                  messagesPerMinuteDescription: 'How many orders one person may give a minute.',
                  maxSteps: 'Steps per Order',
                  maxStepsDescription: 'How many model calls one order may take.',
                  historyMinutes: 'History',
                  historyMinutesDescription: 'Minutes an order remembers of the conversation before it.',
                  orderModel: 'Model for Orders',
                  orderModelDescription:
                    'Tried first for what members ask rux to do. If it cannot answer, the usual order follows.',
                  checkModel: 'Model for Checks',
                  checkModelDescription:
                    'Tried first for checking messages in watched channels. If it cannot answer, the models open to everyone follow.',
                  modelUsual: 'The usual order',
                  giveaways: 'Giveaways and Moderation',
                  giveawayChannelId: 'Default Giveaway Channel ID',
                  giveawayChannelIdDescription: 'On the main server. Used when an order names no channel.',
                  modLogChannelId: 'Mod Log Channel ID',
                  modLogChannelIdDescription: 'On the main server. Every moderation action there is posted here.',
                  giveawayMaxCredits: 'Most Credits per Winner',
                  giveawayMaxWinners: 'Most Winners per Giveaway',
                  giveawayMaxDays: 'Longest Giveaway',
                  giveawayMaxDaysDescription: 'Days.',
                  creditGranters: 'Main Admin (Gives Credits)',
                  creditGrantersDescription:
                    'Discord user IDs. Only they can have rux give someone credits; empty turns it off.',
                  creditMaxPerGrant: 'Most Credits per Gift',
                  tokens: 'Tokens and Memberships',
                  tokensCommand: '/tokens',
                  tokensCommandDescription:
                    "Members whose Discord is linked to an account see their tokens, today's streak and their membership, only for them.",
                  giveawayMaxTokens: 'Most Tokens per Winner',
                  giveawayMaxTokensDescription: 'For giveaways of tokens.',
                  giveawayMaxMembershipDays: 'Most Membership Days per Winner',
                  giveawayMaxMembershipDaysDescription: 'For giveaways of days of a membership.',
                  announceChannelId: 'Announcement Channel ID',
                  announceChannelIdDescription:
                    'On the main server. rux announces double-token windows here; empty: no announcements.',
                  tokenBonusPosts: 'Announce Double Tokens',
                  tokenBonusPostsDescription:
                    'Posts once when a double-token window (Admin › Settings › Economy › Tokens) starts.',
                  servers: 'More Discord Servers',
                  serversDescription:
                    'rux can work on more servers with the same bot (invite it to each, see the invite links above). Each server has its own rules, watched channels, moderator roles, warnings, cases and giveaways; admins, the main admin and credits are the same everywhere. An order in a server acts on that server only; in a DM, an admin or moderator tells rux which server they mean. Removing a server stops rux there.',
                  server: 'Server {number}',
                  serverIdDescription: 'Its Discord server ID.',
                  serverName: 'Name',
                  serverNameDescription: "Who the server belongs to in rux's prompts, e.g. example.com. Empty: {app}.",
                  serverAbout: 'What It Is',
                  serverAboutDescription:
                    'Completes "<name> is …", e.g. "a free VPS host". Empty: a free game server host.',
                  serverTrustedDomains: 'Its Own Sites',
                  serverTrustedDomainsDescription:
                    'More domains the checks treat as the host\'s own on this server, on top of "Our Own Sites".',
                  addServer: 'Add Server',
                  warnings: 'Warnings',
                  warningsDescription:
                    'Warnings add up until an admin clears them. From the first number on, every new warning also times the member out; from the second, it bans them for a while. 0 turns a step off.',
                  warnTimeoutAt: 'Timeout from Warning',
                  warnTimeout: 'Timeout Length',
                  warnTimeoutDescription: 'Like 24h, at most 28d.',
                  warnBanAt: 'Ban from Warning',
                  warnBan: 'Ban Length',
                  warnBanDescription: 'Like 24h; rux lifts the ban afterwards.',
                  ai: 'AI',
                  aiDescription:
                    "neo's providers, with neo's failover. Orders: {orders}. Message checks: {checks} (never the premium models; when these cannot answer, messages are not checked). A change in neo's settings reaches rux within a minute. It calls them directly, so no neo limits apply.",
                  aiNoprofit: 'They come from Zaleris.',
                  aiNone: 'none configured yet',
                  watchGuidelines: 'Watched Channels Also Enforce the Basic Guidelines',
                  watchGuidelinesDescription:
                    'Scams, slurs, harassment, sexual content and advertising: deleted and warned.',
                  spamEnabled: 'Catch Spam Automatically, in Every Channel',
                  spamEnabledDescription:
                    'Flooding, the same message again and again, mass mentions and emoji walls: deleted and warned, without AI.',
                  spamFloodMessages: 'Flooding: Messages',
                  spamFloodMessagesDescription: 'This many messages from one member within the seconds next to it.',
                  spamFloodSeconds: 'Flooding: Seconds',
                  spamDuplicates: 'Repeats: Messages',
                  spamDuplicatesDescription: 'The same message this many times within the seconds next to it.',
                  spamDuplicateSeconds: 'Repeats: Seconds',
                  spamMentions: 'Mentions in One Message',
                  spamEmoji: 'Emoji in One Message',
                  ruleCooldownSeconds: 'Rule Cooldown',
                  ruleCooldownSecondsDescription:
                    'Seconds between two actions of one standing rule on the same member.',
                  trustedDomains: 'Our Own Sites',
                  trustedDomainsDescription:
                    "Domains the checks treat as this host's own on every server, never a scam or an advert, each with its subdomains (e.g. example.com). The panel's address and the Discord invite always count.",
                  noprofit: 'Zaleris',
                  noprofitSecret: "Secret of Zaleris's rux Routes",
                  noprofitSecretDescription:
                    "Empty: the Zaleris API secret. Set it when Zaleris signs rux's routes with another secret.",
                  secretStored: 'A secret is stored. Leave this empty to keep it, or type a new one to replace it.',
                  secretMissing: 'No secret of its own yet.',
                },
                toast: {
                  updated: 'rux settings saved.',
                },
              },
            },
            // plugged.host: neo on Discord (docs/features/neo-discord.md)
            neoDiscord: {
              title: 'neo on Discord',
              page: {
                title: 'neo on Discord',
                intro:
                  'neo answers account questions on the Discord server, for anyone, linked or not: in DMs, when @mentioned, when replied to, or, with name calls on, with "hey neo". For a server problem it sends people to neo in the panel. It runs as the assistant bot: turn it on, set its token and see its state on the Discord tab. It uses neo’s models, limits and retention days.',
                form: {
                  nameCalls: 'Answer When Called by Name',
                  nameCallsDescription:
                    'Also answer messages on the server that start with the bot’s name ("hey neo, …"). Needs the Message Content Intent in Discord’s Developer Portal, or the bot cannot connect. Applies after a restart of the panel, or after turning the assistant bot off and on again on the Discord tab.',
                  messagesPerMinute: 'Messages per Minute',
                  messagesPerMinuteDescription:
                    'How many messages one Discord account may send the bot a minute. The ones over it are ignored.',
                  maxSteps: 'Steps per Answer',
                  maxStepsDescription: 'Model calls one answer may take, account lookups included.',
                  historyMinutes: 'Remember Answers For (Minutes)',
                  historyMinutesDescription:
                    'How old an earlier answer in the same channel may be for the bot to remember it.',
                  historyTurns: 'Answers Remembered',
                  historyTurnsDescription:
                    'How many earlier answers in the same channel the bot remembers. 0 remembers none.',
                },
                toast: {
                  updated: 'neo on Discord settings saved.',
                },
              },
            },
            devboxes: {
              title: 'Devboxes',
              page: {
                title: 'Devboxes',
                form: {
                  enabled: 'Devboxes',
                  enabledDescription:
                    'Servers get a VS Code page: a devbox next to the game server with its files at /server, reached over SSH or in the browser. Needs abuse protection on and the devbox egg below.',
                  egg: 'Devbox Egg',
                  eggDescription:
                    'The egg devbox servers are made from (docs/eggs/devbox.json, imported into any nest).',
                  eggPlaceholder: 'Choose the egg',
                  image: 'Image',
                  imageDescription:
                    "Empty uses the egg's first image. A digest (…@sha256:…) pins one build. Running devboxes pick a change up at their next start.",
                  membersOnly: 'Members Only',
                  membersOnlyDescription: 'Only members get a devbox (Economy › Memberships). Off: everyone.',
                  resources: 'Resources',
                  resourcesDescription:
                    "On top of the game server's: CPU in % (100 is one thread), memory and disk in MiB.",
                  cpu: 'CPU',
                  memory: 'Memory',
                  disk: 'Disk',
                  premiumDescription: 'For a devbox paid by someone with the second membership.',
                  premiumCpu: 'CPU (Second Membership)',
                  premiumMemory: 'Memory (Second Membership)',
                  premiumDisk: 'Disk (Second Membership)',
                  lifecycle: 'Lifecycle',
                  idleMinutes: 'Idle Stop',
                  idleMinutesDescription: 'Minutes without a connection before a devbox stops.',
                  maxHours: 'Longest Run',
                  maxHoursDescription: 'Hours after its start a devbox stops, connected or not.',
                  runningPerUser: 'Running per Person',
                  runningPerUserDescription:
                    'Devboxes one person may have running at once: their own and the shared ones on servers they own.',
                  cleanupDays: 'Cleanup',
                  cleanupDaysDescription: 'Days without use after which a stopped devbox is deleted with its home.',
                  panelUrl: 'Panel URL for Devboxes',
                  panelUrlDescription: "Where devboxes reach the panel. Empty: the panel's URL (Application).",
                  browser: 'VS Code in the Browser',
                  webDomain: 'Browser Domain',
                  webDomainDescription:
                    "Each devbox answers at https://<name>.<this domain> through the edge. A domain of its own, never the panel's. Empty switches the browser version off.",
                  webOriginIp: 'Edge Address',
                  webOriginIpDescription:
                    "The edge's public IPv4. Each devbox gets a proxied DNS record pointing at it.",
                  cloudflareToken: 'Cloudflare API Token',
                  cloudflareTokenStored:
                    'A token is stored. Leave this empty to keep it, or type a new one to replace it.',
                  cloudflareTokenMissing:
                    'No token: the subdomains token is used. It needs Zone › DNS › Edit on the browser domain.',
                },
                certificates: 'Certificates',
                certificatesStored:
                  "The devbox CA and the edge's certificate exist. Write them to the edge with panel-rs devboxes edge-certificates --dir <directory>. Replacing them needs the edge's files written again, and running devboxes a restart.",
                certificatesMissing:
                  'No certificates yet. VS Code in the browser needs them: the edge and the devboxes check each other with them.',
                button: {
                  createCertificates: 'Create Certificates',
                  replaceCertificates: 'Replace Certificates',
                },
                toast: {
                  updated: 'Devbox settings saved.',
                  certificates: 'Certificates made. Write them to the edge again.',
                },
              },
            },
            // plugged.host
            placement: {
              title: 'Placement',
              page: {
                title: 'Placement Settings',
                form: {
                  pauseEnabled: 'Pause Busy Nodes',
                  pauseEnabledDescription:
                    'A node over the line takes no new servers, for admins either, until it has been under the line for five minutes. A node paused by hand stays paused.',
                  pausePercent: 'Line (%)',
                  pausePercentDescription: 'Memory or CPU use above which a node is paused.',
                  unreachableAfter: 'Missed Checks',
                  unreachableAfterDescription:
                    'Checks in a row a node may miss before it is paused. The panel checks every node once a minute.',
                  diskPercent: 'Disk Line (%)',
                  diskPercentDescription:
                    'Disk use above which a node takes no new servers, moves or restores, even with Pause Busy Nodes off. 0 turns it off. A node that reports no disk use is never paused for it.',
                  small: 'Small Nodes',
                  smallOffset: 'Lower Line by (Points)',
                  smallOffsetDescription:
                    'On a small node the line is this much lower, as one busy server weighs more there.',
                  smallMemoryGb: 'Memory Under (GiB)',
                  smallThreads: 'Threads Under',
                  ports: 'Ports',
                  portRanges: 'Deployment Port Ranges',
                  portRangesDescription:
                    'Ports the panel makes new allocations on when a node has no free one: for a new server, a move, a restore or a port a player adds. Ranges and single ports from 1024 up, comma separated; earlier ones are used first.',
                },
                toast: {
                  updated: 'Placement settings updated.',
                },
              },
            },
            // plugged.host
            queue: {
              title: 'Start Queue',
              page: {
                title: 'Start Queue Settings',
                form: {
                  enabled: 'Queue Starts on Busy Nodes',
                  enabledDescription:
                    "A player's start waits its turn while the server's node is over the line or others are already waiting there, and every start waits while the shortest wait is above 0. Admins and the exempt roles never wait.",
                  includeRestart: 'Queue Restarts',
                  includeRestartDescription: 'A restart waits too; the server keeps running until its turn.',
                  linePercent: 'Line (%)',
                  linePercentDescription:
                    "Memory or CPU use above which a node holds starts back. On a small node it is lower by the placement settings' offset.",
                  minWait: 'Shortest Wait (Seconds)',
                  minWaitDescription:
                    'Every start waits at least this long on the queue page, even on a quiet node, as on the Pelican panel. 0 queues starts on busy nodes only.',
                  maxWait: 'Longest Wait (Seconds)',
                  maxWaitDescription: 'After this a start goes out however busy the node is.',
                  releaseInterval: 'Seconds Between Starts',
                  releaseIntervalDescription:
                    'A node lets one start go at a time and waits this long before it is measured for the next.',
                  passMinutes: 'Free Pass (Minutes)',
                  passMinutesDescription:
                    "After a start was let go, the server's next start within this time does not wait.",
                  exemptRoles: 'Exempt Roles',
                  exemptRolesDescription: 'Members of these roles never wait, like admins.',
                  move: 'Moving Off a Busy Node',
                  moveOffer: 'Offer a Move',
                  moveOfferDescription:
                    'The queue page offers to move the server to the quietest other node of its location, when moving servers is on and the user may move this one.',
                  moveRequiresMembership: 'Only for Members',
                  moveRequiresMembershipDescription: 'Only accounts with a membership see the offer.',
                  moveMaxDisk: 'Largest Server (MiB)',
                  moveMaxDiskDescription:
                    'A move copies the whole server, so only servers with a disk limit under this are offered one; servers with unlimited disk never are. 0 offers it at any size.',
                },
                toast: {
                  updated: 'Start queue settings updated.',
                },
              },
            },
            // plugged.host: paid servers and their per-unit prices (docs/features/dedicated.md)
            paid: {
              title: 'Paid Servers',
              page: {
                title: 'Paid Servers Settings',
                form: {
                  enabled: 'Sell Paid Servers',
                  enabledDescription:
                    'Players build their own size on the Paid page and pay a month of it from their Funds. It needs a node with the Dedicated role. Without Zaleris they order through support.',
                  help: "Each resource costs its price per unit. The minimum is what every paid server gets; each unit above it costs the extra percentage more. Free units are part of the minimum and cost nothing. A month's price is the sum of the three, rounded to the cent once. Paid servers keep the price and size they were ordered at.",
                  cpu: 'CPU Threads',
                  memory: 'Memory (GB)',
                  disk: 'Storage (GB)',
                  price: 'Price per Unit',
                  priceThread: 'Euros per thread a month, up to four decimals.',
                  priceGb: 'Euros per GB a month, up to four decimals.',
                  extra: 'Extra Above the Minimum',
                  extraDescription: 'Percent added to each unit above the minimum.',
                  min: 'Minimum',
                  max: 'Maximum',
                  step: 'Step',
                  free: 'Included Free',
                  freeDescription: 'Units of the minimum that cost nothing, at most the minimum.',
                  examples: 'Examples',
                  example: '{threads} threads · {memory} GB · {disk} GB: {price} / month',
                },
                toast: {
                  updated: 'Paid servers settings updated.',
                },
              },
            },
            // plugged.host
            limbo: {
              title: 'Limbo',
              page: {
                title: 'Limbo Settings',
                form: {
                  enabled: 'Park Idle Servers',
                  enabledDescription:
                    "A server nobody used for a while is stopped, later parked until its owner restores it from the server page. Parking backs it up off its node and removes it when its backups leave the node (S3, or restic off the node); otherwise it stays on its node, suspended. Admins' servers are never touched.",
                  stopMinutes: 'Stop After (Minutes)',
                  stopMinutesDescription: 'A running server nobody used for this long is stopped.',
                  parkMinutes: 'Park After (Minutes)',
                  parkMinutesDescription:
                    'A stopped server nobody used for this long is parked: backed up and removed from its node when its backups leave the node, else suspended on its node with its files.',
                  maxPerRun: 'Servers per Minute',
                  maxPerRunDescription: 'How many servers are stopped and how many are parked each minute, at most.',
                  exemptMembers: 'Spare Members',
                  exemptMembersDescription: 'Servers of accounts with a membership are never stopped or parked.',
                  deleteAfterDays: 'Delete After (Days)',
                  deleteAfterDaysDescription:
                    "A server parked for this long is deleted, with its files, unless its owner restored it first. Its backups go to the deleted servers' hold. 0 never deletes.",
                  cost: 'Restoring',
                  costEarly: 'Early Restore (Tokens)',
                  costEarlyDescription: 'What a restore costs soon after parking. 0 is free.',
                  costLate: 'Late Restore (Tokens)',
                  costLateDescription: 'What a restore costs after that. 0 is free.',
                  costWindowHours: 'Early Window (Hours)',
                  costWindowHoursDescription: 'How long after parking the early price applies.',
                },
                toast: {
                  updated: 'Limbo settings updated.',
                },
              },
            },
            // plugged.host
            ads: {
              placement: 'Placement',
              adsterra: 'Adsterra',
              monetag: 'Monetag',
              room: 'Waiting Room',
              adblock: 'Ad Blockers',
              inGame: 'In-Game',
              promos: 'Promotions',
              page: {
                titles: {
                  placement: 'Ad Placement',
                  adsterra: 'Adsterra',
                  monetag: 'Monetag',
                  room: 'Start Waiting Room',
                  adblock: 'Ad Blockers',
                  inGame: 'In-Game Messages',
                  promos: 'Promotions',
                },
                form: {
                  enabled: 'Show Ads',
                  enabledDescription:
                    'Nothing shows until a zone, a tag or a sponsored banner exists. Admin pages never show ads. In-game messages have their own switch.',
                  showAccount: 'On the Dashboard',
                  showAccountDescription: 'The server list, the account pages, Create Server and the store.',
                  showServer: 'On Server Pages',
                  showServerDescription: "A server's console and its other pages.",
                  memberFree: 'Fewer Ads for Members',
                  memberFreeDescription:
                    'The second membership sees no ads; the first sees only the waiting room before a start, no banners or popups. Off: members see every ad, refreshing slower.',
                  slots: 'Slots',
                  slotTop: 'Top Banner',
                  slotTopDescription: 'The sponsored top banners (Admin › Sponsored Banners) above every page.',
                  slotServerTools: 'Server Pages Strip',
                  slotServerToolsDescription:
                    "A 468×60 or 320×50 banner under the header of a server's pages, not on the console.",
                  slotPages: 'Page Rectangles',
                  slotPagesDescription: 'A 300×250 banner on Create Server, the store and the server list.',
                  slotFoot: 'Page Foot',
                  slotFootDescription: 'A leaderboard and the native unit at the foot of every page.',
                  maxUnitsPerPage: 'Units per Page',
                  maxUnitsPerPageDescription:
                    'The most units the server pages strip and the page rectangles fill together on one page. 0 fills none of them.',
                  refresh: 'Refresh',
                  refreshSeconds: 'Refresh After (Seconds)',
                  refreshSecondsDescription: 'A unit that holds an ad reloads after this long in view. 0 never.',
                  refreshMemberSeconds: 'Refresh for Members (Seconds)',
                  refreshMemberSecondsDescription:
                    'The same for the first membership, never shorter than the above. 0 never.',
                  zones: 'Banner Zones',
                  zonesDescription:
                    "Paste Adsterra's Banner snippets as they are, or one key:WIDTHxHEIGHT:host per line. Sizes: 728x90, 468x60, 320x50, 300x250, 160x600 and 160x300. Each slot gets the widest zone that fits it, and no zone shows twice on a page.",
                  frameOrigin: 'Ad Frame Address',
                  frameOriginDescription:
                    "Another address of this panel, best on another domain (https://ads.example.net), that serves only /api/ads/unit. The ad frames then load from it with an origin of their own, which some networks need to fill. Empty: they load from the panel's address, isolated.",
                  native: 'Native Banner',
                  nativeScript: 'Native Banner Script',
                  nativeScriptDescription: 'The script URL or the whole snippet. Empty: no native unit.',
                  nativeContainer: 'Native Banner Container',
                  nativeContainerDescription: "The id of the snippet's empty div. Empty: taken from the script URL.",
                  nativeHeight: 'Native Banner Height',
                  nativeHeightDescription: 'Pixels kept for the native unit.',
                  pageScripts: 'Page Scripts',
                  socialBarScript: 'Social Bar Script',
                  socialBarScriptDescription:
                    'The script URL or the whole snippet. It runs in the page itself, not in a frame.',
                  socialBarEverywhere: 'Social Bar on Every Page',
                  socialBarEverywhereDescription:
                    'Off: only in the waiting rooms, when they carry it. Never on the console.',
                  popunderScript: 'Popunder Script',
                  popunderScriptDescription:
                    'Runs only in the waiting rooms, where players were told the ads pay for their server.',
                  roomScript: 'Waiting Room Zone',
                  roomScriptDescription:
                    "A Social Bar or Vignette zone of the waiting rooms' own, so what they earn shows separately.",
                  cspHosts: 'More Script Hosts',
                  cspHostsDescription:
                    "Hosts the page scripts load further scripts from, one per line. The scripts' own hosts are allowed already.",
                  monetagPushZone: 'In-Page Push Zone',
                  monetagPushZoneDescription: "The zone id from Monetag's In-Page Push tag. Empty: off.",
                  monetagPushSrc: 'In-Page Push Script',
                  monetagPushSrcDescription: 'The script URL from the same tag.',
                  monetagVignetteZone: 'Vignette Zone',
                  monetagVignetteZoneDescription: "The zone id from Monetag's Vignette tag. Empty: off.",
                  monetagVignetteSrc: 'Vignette Script',
                  monetagVignetteSrcDescription: 'The script URL from the same tag.',
                  monetagVignetteMinutes: 'Minutes Between Vignettes',
                  monetagVignetteMinutesDescription: 'Per browser. 0: on every page load.',
                  monetagVignetteMembers: 'Vignette for the First Membership',
                  monetagVignetteMembersDescription:
                    'Off: members never get the Vignette. Monetag never loads on the console or in the waiting rooms.',
                  monetagVerification: 'Site Verification',
                  monetagVerificationDescription: "Monetag's verification code, put into the head of every page.",
                  roomEnabled: 'Start Waiting Room',
                  roomEnabledDescription:
                    "A player's start goes out at once, and the player waits on a page with ads while the server comes up. Admins and accounts without ads never wait.",
                  roomCpu: 'CPU Line (%)',
                  roomCpuDescription: 'Servers with a CPU limit above this wait. 0: every server.',
                  roomMemory: 'Memory Line',
                  roomMemoryDescription: 'Servers with more memory than this wait. 0: every server.',
                  roomDisk: 'Disk Line',
                  roomDiskDescription: 'Servers with more disk than this wait. 0: every server.',
                  roomMinSeconds: 'Shortest Stay (Seconds)',
                  roomMinSecondsDescription:
                    'The room lets the player through once the server runs and this much time has passed.',
                  roomMaxSeconds: 'Longest Stay (Seconds)',
                  roomMaxSecondsDescription: 'After this the room lets the player through however far the server is.',
                  roomPassMinutes: 'Free Pass (Minutes)',
                  roomPassMinutesDescription:
                    "After a room, the same player's starts of that server within this time do not wait.",
                  carries: 'What the Rooms Show',
                  roomBanner: 'Banners',
                  roomBannerDescription:
                    'The zones the page has left, the 160×600 and 160×300 ones too. The start queue shows them as well.',
                  roomNative: 'Native Banner',
                  roomNativeDescription: 'The native unit, once per page.',
                  roomSocialBar: 'Social Bar',
                  roomSocialBarDescription: 'The Social Bar from the Adsterra tab.',
                  roomPopunder: 'Popunder',
                  roomPopunderDescription: 'The Popunder from the Adsterra tab.',
                  roomInterstitial: 'Waiting Room Zone',
                  roomInterstitialDescription: 'The waiting room zone from the Adsterra tab.',
                  // plugged.host: docs/features/ads.md#day-pass
                  dayPass: 'Day Pass',
                  dayPassEnabled: 'Sell a Day Pass',
                  dayPassEnabledDescription:
                    'The room offers "Skip the wait" for tokens: the user\'s starts skip every room, on all their servers, for a while.',
                  dayPassTokens: 'Day Pass Price (Tokens)',
                  dayPassTokensDescription: 'What one pass costs.',
                  dayPassHours: 'Day Pass Length (Hours)',
                  dayPassHoursDescription:
                    'How long one pass lets starts skip the room; a pass bought early adds to what is left.',
                  adblockEnabled: 'Ask to Allow Ads',
                  adblockEnabledDescription: 'On pages with ads, a visitor with an ad blocker is asked to allow them.',
                  adblockMode: 'How',
                  adblockModeDescription:
                    'Notice: a note at the top that can be closed. Modal: a dialog that can be closed after a few seconds. Block: a dialog that stays until the blocker is off.',
                  adblockModes: {
                    notice: 'Notice',
                    modal: 'Modal',
                    block: 'Block',
                  },
                  adblockGrace: 'Seconds Before Closing',
                  adblockGraceDescription: 'How long the dialog stays before it can be closed.',
                  adblockDismissHours: 'Hours Away After Closing',
                  adblockDismissHoursDescription:
                    'A closed notice or dialog stays away this long. 0: it is back on the next page load.',
                  adblockProbe: 'Test the Ad Hosts',
                  adblockProbeDescription: 'Also count it as blocked when the ad host does not answer the browser.',
                  adblockSkipConsole: 'Not on the Console',
                  adblockSkipConsoleDescription: 'The console never asks.',
                  adblockMessage: 'Message',
                  adblockMessageDescription: 'Replaces the default text.',
                  inGameEnabled: 'In-Game Messages',
                  inGameEnabledDescription:
                    'Running Minecraft servers of accounts without the second membership get a chat message now and then, also while Show Ads is off.',
                  inGameMessage: 'Message',
                  inGameMessageDescription: 'One line. Empty: "This server is hosted on" and the panel\'s name.',
                  inGameInterval: 'Every (Minutes)',
                  inGameIntervalDescription: 'How often each server gets it.',
                  // plugged.host: docs/features/promos.md
                  promoEnabled: 'Membership Popup',
                  promoEnabledDescription:
                    "A card at the window's corner for users without a membership who see ads: the membership closest to their tokens, its perks and how far they are. Never on an account's first day.",
                  promoHours: 'Hours Between Popups',
                  promoHoursDescription: 'A user sees it at most once in this time, on any device.',
                  offersEnabled: 'Offers Where a Limit Is Felt',
                  offersEnabledDescription:
                    'One line with a link on the start queue (the second membership goes first), on Create Server when the allowance is used up (the Resource Store) and on the Panel Access page (the memberships include it).',
                  promoClips: 'Promo Clips',
                  promoVideos: 'Promo Clips in the Ad Slots',
                  promoVideosDescription:
                    "The clips in public/promo/ take turns with the other units, to the same audience: a video in the waiting rooms, the poster in the page rectangles. The first membership's clip never goes to members.",
                  promoVideoShare: 'Share of the Slots (%)',
                  promoVideoShareDescription:
                    'How often a slot shows a clip instead of its unit; a slot with nothing else shows one too. 0: never.',
                },
                toast: {
                  updated: 'Ad settings updated.',
                },
              },
            },
            // plugged.host
            tour: {
              title: 'Welcome Tour',
              page: {
                title: 'Welcome Tour Settings',
                form: {
                  enabled: 'Show the Welcome Tour',
                  enabledDescription:
                    'Users who have not finished or skipped it see a short guide over the server list, then over the first console they open. Turning it off hides it for everyone at once.',
                  version: 'Tour Version',
                  versionDescription:
                    'Raise it to show the tour again to everyone who already saw or skipped it, for example after the panel changed.',
                },
                toast: {
                  updated: 'Welcome tour settings updated.',
                },
              },
            },
            // plugged.host: docs/features/reviews.md
            reviews: {
              title: 'Reviews',
              page: {
                title: 'Review Settings',
                form: {
                  url: 'Review Page',
                  urlDescription:
                    'Where players write a review: the https link a review site gives for writing one. Players then see a prompt above their server list and a link in the account menu. Leave it empty to turn both off.',
                  site: 'Site Name',
                  siteDescription: "The review site's name as players see it. Empty: the review page's host name.",
                  delayDays: 'Ask After (Days)',
                  delayDaysDescription:
                    'How old an account with a server must be before the prompt shows. Everyone is asked the same way at the same point; staff (anyone with admin permissions) never are, as review sites forbid it.',
                  intervalDays: 'Ask Again After (Days)',
                  intervalDaysDescription:
                    'How long the prompt stays away once a player closed or followed it. 0: it never comes back.',
                },
                toast: {
                  updated: 'Review settings updated.',
                },
              },
            },
            // plugged.host
            recovery: {
              title: 'Recovery',
              page: {
                title: 'Recovery Settings',
                form: {
                  deletedHoldDays: 'Keep Deleted Servers’ Backups (Days)',
                  deletedHoldDaysDescription:
                    'How long the newest system backup of a deleted server stays downloadable from its owner’s Backups page. Older system backups of it are removed at once. 0 deletes them with the server.',
                  failoverMode: 'Node Failover',
                  failoverModeDescription:
                    'Whether a down node’s servers are restored on the other nodes of its location from their newest backup off the node (the node’s Failover tab).',
                  failoverModeOff: 'Off',
                  failoverModeManual: 'By hand, from the node’s Failover tab',
                  failoverModeNotify: 'By hand, and report a down node to the admins without restoring',
                  failoverModeAuto: 'Automatically, and by hand',
                  failoverAfter: 'Automatic Failover After (Minutes)',
                  failoverAfterDescription:
                    'How long a node must be unreachable (checked once a minute) before its servers are failed over, or the node is reported. One failover runs at a time, and only while most other nodes answer.',
                  failoverParallel: 'Servers Restored at Once',
                  failoverParallelDescription:
                    'How many servers of one failover are moved and restored at the same time.',
                },
                toast: {
                  updated: 'Recovery settings updated.',
                },
              },
            },
            // plugged.host
            economy: {
              store: 'Resource Store',
              tokens: 'Tokens',
              memberships: 'Memberships',
              page: {
                storeTitle: 'Credits and the Resource Store',
                tokensTitle: 'Tokens and Earning',
                membershipsTitle: 'Memberships',
                form: {
                  secretStored: 'Stored. Leave empty to keep it.',
                  secretMissing: 'Not set.',
                  creditsEnabled: 'Credits',
                  creditsEnabledDescription:
                    'Credits buy CPU, memory and disk in the Resource Store, and the second membership. With Zaleris connected they are its credits. Turned off, the store is hidden; balances are kept.',
                  startingCredits: 'Starting Credits',
                  startingCreditsDescription:
                    'Credits every account gets once, the first time its balance is shown (without Zaleris).',
                  discountSection: 'Sale',
                  storeDiscount: 'Discount (%)',
                  storeDiscountDescription:
                    'Taken off every price the sale covers while it runs, with or without Zaleris. 0 turns it off.',
                  storeDiscountName: 'Name',
                  storeDiscountNameDescription:
                    'What the store calls the sale, such as Halloween special. Empty: Sale.',
                  storeDiscountStarts: 'Starts',
                  storeDiscountStartsDescription: 'In your browser’s time zone. Empty: right away.',
                  storeDiscountEnds: 'Ends',
                  storeDiscountEndsDescription: 'Shown in the store. Empty: until the discount is set back to 0.',
                  storeDiscountCovers: 'Covers',
                  storeDiscountCoversDescription:
                    'What the discount is taken off. Memberships: purchases, gifts and automatic renewals, with a banner on the Membership page.',
                  storeDiscountCoversStore: 'The Resource Store',
                  storeDiscountCoversMemberships: 'The memberships',
                  storeDiscountCoversBoth: 'Both',
                  storeDiscountPeak: 'Peak day',
                  storeDiscountPeakDescription:
                    'For a sale that climbs and falls: from the day it starts the percent rises each day to the Discount on this day, then falls each day until the day it ends, in whole percents, changing at 00:00 UTC. Needs Starts and Ends. Empty: the same percent every day.',
                  storeDiscountLook: 'Look',
                  storeDiscountLookDescription:
                    'Plain: a note above the prices. Holiday: a winter card with today’s and tomorrow’s percent and the whole curve, and a strip at the top of the other pages while the sale runs.',
                  storeDiscountLookPlain: 'Plain',
                  storeDiscountLookHoliday: 'Holiday',
                  storeDiscountPreview: 'Curve: {days}',
                  storeDiscountPreviewDay: '{date} {percent}%',
                  storeDiscountPreviewMissing: 'Set Starts and Ends to see the curve.',
                  storeDiscountPreviewInvalid:
                    'The peak day must be on or after the day the sale starts and before the day it ends (UTC).',
                  tokensEnabled: 'Tokens',
                  tokensEnabledDescription:
                    'Tokens are earned through surveys and sponsored links and buy the memberships.',
                  dailyTokens: 'Daily Tokens',
                  dailyTokensDescription:
                    'Tokens every account gets once a day, the first time it looks. 0 gives none.',
                  panelAccessSection: 'Panel Access',
                  panelAccessEnabled: 'The Panel Costs Tokens',
                  panelAccessEnabledDescription:
                    'Accounts without a membership pay for the panel itself. They can still earn tokens, buy access, change their settings and log out.',
                  panelAccessTokens: 'Tokens per Month',
                  panelAccessTokensDescription: 'Memberships and administrators never pay. 0 makes the panel free.',
                  panelAccessDays: 'Days per Payment',
                  // plugged.host: docs/features/promos.md#profile-badges
                  badgesSection: 'Profile Badges',
                  badgesEnabled: 'Sell Profile Badges',
                  badgesEnabledDescription:
                    'Users buy preset badges on their account page, for good, and show one next to their name. Bought badges stay shown when this is off.',
                  badgeTokens: 'Tokens per Badge',
                  badgeTokensDescription: 'What one badge costs.',
                  badgesHint:
                    "Each badge's label, colour and optional Discord role. The role is granted while the badge is shown; the bot needs Manage Roles and its own role above it.",
                  badgeLabel: 'Label',
                  badgeLabelDescription: 'Empty: the translated default.',
                  badgeColor: 'Colour',
                  badgeDiscordRole: 'Discord role ID',
                  badgeDiscordRoleDescription: 'Optional. The role given while this badge is shown.',
                  membershipEnabled: 'Memberships',
                  membershipEnabledDescription:
                    'Both are bought for some days at a time. The first opens the locations with the tier “plus”; the second gives everything the first does, opens the tier “premium” too and needs no first membership.',
                  plusName: 'First Membership’s Name',
                  plusNameDescription: 'What players see, such as Plus.',
                  plusplusName: 'Second Membership’s Name',
                  plusplusNameDescription: 'What players see, such as Premium.',
                  plusTokens: 'First Membership: Tokens',
                  plusDays: 'First Membership: Days',
                  plusplusTokens: 'Second Membership: Tokens',
                  plusplusTokenDays: 'Second Membership: Days for Tokens',
                  plusplusCredits: 'Second Membership: Credits',
                  plusplusCreditsDescription: '0 does not sell it for credits.',
                  plusplusCreditDays: 'Second Membership: Days for Credits',
                  plusBurstCores: 'First Membership: Burst Cores',
                  plusBurstCoresDescription:
                    'CPU above each server’s limit, 100% per core, used while the node has it to spare. Outside the allowance and the store; paid CPU wins when the node is busy.',
                  plusplusBurstCores: 'Second Membership: Burst Cores',
                  plusplusBurstCoresDescription: 'The total while it runs, not added to the first membership’s.',
                  renewalsSection: 'Renewals and Gifts',
                  endsSoonEnabled: 'Ends-Soon Notice',
                  endsSoonEnabledDescription:
                    'A notification before a membership or paid panel access ends: when, whether it renews by itself and whether the balance covers it, with a Renew link. One per end.',
                  endsSoonHours: 'Hours Before the End',
                  autoRenewEnabled: 'Auto-Renew',
                  autoRenewEnabledDescription:
                    'Members may have a membership renew by itself as it ends, at its price then (a sale included), while their balance covers it. Off for each membership until its member switches it on.',
                  giftsEnabled: 'Gifts',
                  giftsEnabledDescription:
                    'Accounts may buy a membership for another account with tokens, at its normal or sale price. Tokens themselves are never given.',
                  giftsPerDay: 'Gifts per Day',
                  giftsPerDayDescription: 'Per buyer, over the last 24 hours.',
                  bundleSection: 'Included With the Second Membership',
                  bundleEnabled: 'Include a Membership on Another Panel',
                  bundleEnabledDescription:
                    'While the second membership runs, the panel below gives the account its membership too, such as switched.cloud Plus with Premium, and the other way round its second membership includes the first one here (it posts to /api/memberships/bundle). Each panel tells the other within a minute of every change and once a day for every membership that runs. Needs Zaleris: both panels know the account by its Zaleris account.',
                  bundleUrl: 'Panel URL',
                  bundleUrlDescription: 'Where the other panel is, starting with https://.',
                  bundleName: 'Name',
                  bundleNameDescription:
                    'What the Membership page lists under the second membership, such as switched.cloud Plus.',
                  bundleSourceName: 'Their Second Membership’s Name',
                  bundleSourceNameDescription:
                    'The other way round: the other panel’s membership that includes the first membership here, such as switched.cloud Premium.',
                  bundleSecret: 'Shared Secret',
                  bundleSecretDescription:
                    'At least 32 characters, the same on the other panel; it signs every request.',
                  storeSection: 'Prices',
                  storeNote:
                    'Without Zaleris: what a step costs and where prices climb. With Zaleris its store and prices are used.',
                  cpuStep: 'CPU Step (%)',
                  stepDescription: 'How much one step adds; 0 does not sell it. Memory and disk in MiB.',
                  cpuPrice: 'CPU Step Price (Credits)',
                  limitCpu: 'CPU Limit (%)',
                  memoryStep: 'Memory Step (MiB)',
                  memoryPrice: 'Memory Step Price (Credits)',
                  limitMemory: 'Memory Limit (MiB)',
                  diskStep: 'Disk Step (MiB)',
                  diskPrice: 'Disk Step Price (Credits)',
                  limitDisk: 'Disk Limit (MiB)',
                  priceFloor: 'Lowest Price (%)',
                  priceFloorDescription: 'The least a step costs on the way to the limit, in percent of its price.',
                  softLimit: 'Soft Limit (%)',
                  softLimitDescription: 'Where prices get steep, in percent of the limit.',
                  softMultiplier: 'Price at the Soft Limit (×)',
                  softMultiplierDescription: 'What a step costs at the soft limit, as a multiple of its price.',
                  doubling: 'Doubling Every (%)',
                  doublingDescription: 'Past the soft limit the price doubles every this many percent of the limit.',
                  earnSection: 'Earning Tokens',
                  claimMinutes: 'Minutes to Finish a Link',
                  claimMinutesDescription: 'How long a player has to come back from a sponsored link.',
                  linkDecayPercent: 'Less per Further Link (%)',
                  linkDecayPercentDescription:
                    'Advertisers pay less for a person they already showed ads to: each further link a person finishes on the same provider the same day pays this many percent less than the one before. 0 pays every link in full.',
                  linkFloorPercent: 'Lowest Reward (%)',
                  linkFloorPercentDescription:
                    'A link never pays less than this share of its full reward, however many came before it that day.',
                  linkvertiseEnabled: 'Linkvertise',
                  linkvertiseEnabledDescription: 'Needs the anti-bypass API token from Linkvertise’s dashboard.',
                  linkvertiseToken: 'Linkvertise Anti-Bypass Token',
                  linkvertisePublisher: 'Linkvertise Publisher ID',
                  linkvertisePublisherDescription:
                    'For Linkvertise’s Full Script on the Tokens page. Without it, the link below is used.',
                  linkvertiseWhitelist: 'Full Script Whitelist',
                  linkvertiseWhitelistDescription:
                    'Patterns of the links the script turns into Linkvertise links, comma separated. Empty: lvr= (the Tokens page’s own link).',
                  linkvertiseLink: 'Linkvertise Link',
                  linkvertiseLinkDescription:
                    'A Linkvertise link to the panel; {returnPlain} or {returnB64} in it is replaced with the way back to the Tokens page.',
                  reward: 'Tokens per Link',
                  dailyCap: 'Links per Day',
                  dailyCapDescription: 'Per account; 0 has no limit.',
                  vyloEnabled: 'Vylo',
                  vyloEnabledDescription:
                    'Needs the API key from Vylo’s dashboard. A short link is made for every trip.',
                  vyloApiKey: 'Vylo API Key',
                  vyloMinSeconds: 'Shortest Trip (Seconds)',
                  vyloMinSecondsDescription: 'A trip back faster than this does not count.',
                  cutyEnabled: 'Cuty',
                  cutyEnabledDescription:
                    'Needs the API key from Cuty’s dashboard. A short link is made for every trip.',
                  cutyApiKey: 'Cuty API Key',
                  shrinkearnEnabled: 'ShrinkEarn',
                  shrinkearnEnabledDescription:
                    'Needs the API key from ShrinkEarn’s dashboard. A short link is made for every trip.',
                  shrinkearnApiKey: 'ShrinkEarn API Key',
                  shrinkmeEnabled: 'ShrinkMe',
                  shrinkmeEnabledDescription:
                    'Needs the API key from ShrinkMe’s dashboard. A short link is made for every trip.',
                  shrinkmeApiKey: 'ShrinkMe API Key',
                  adfocusEnabled: 'AdFoc.us',
                  adfocusEnabledDescription:
                    'Needs the API key from AdFoc.us’s Tools › API page. A short link is made for every trip.',
                  adfocusApiKey: 'AdFoc.us API Key',
                  cpxResearchEnabled: 'CPX Research',
                  cpxResearchEnabledDescription:
                    'A survey wall, first on the Tokens page: each survey pays what CPX Research shows for it, and the tokens arrive with its postback. Needs the App ID and the Secure Hash from the app’s page in CPX Research’s dashboard.',
                  cpxResearchAppId: 'CPX Research App ID',
                  cpxResearchSecret: 'CPX Research Secure Hash',
                  cpxResearchDailyCap: 'Surveys per Day',
                  cpxResearchDailyCapDescription:
                    'Finished surveys that pay, per account. Screen-outs and bonuses are paid and do not count. 0 has no limit.',
                  cpxResearchPostback: 'Postback URL',
                  cpxResearchPostbackDescription:
                    'Paste this into the app’s Postback Settings at CPX Research (click to copy). CPX’s servers call it, so a proxy or CDN in front of the panel must let them through.',
                  cpxResearchRewards:
                    'In the app’s Reward Settings, name the currency Token (plural Tokens) and set the Currency Factor: the tokens a dollar of your earnings is worth. That is what the wall shows for each survey and what it pays.',
                  // plugged.host: the Tokens page's streak, double tokens, first-week tasks, referrals
                  streakSection: 'Daily Streak',
                  streakEnabled: 'Daily Streak',
                  streakEnabledDescription:
                    'A button at the top of the Tokens page pays tokens once a UTC day. A missed day starts the streak again at day 1. Daily Tokens above are separate.',
                  streakRewards: 'Tokens per Day',
                  streakRewardsDescription:
                    'What days 1, 2, 3 … of a streak pay, comma separated, up to 2 decimals (1 to 14 values). The last one repeats.',
                  bonusSection: 'Double Tokens',
                  tokenBonusPercent: 'Bonus',
                  tokenBonusPercentDescription:
                    'Percent more on every sponsored link and survey while it runs: 100 doubles them, 0 is off. Daily caps stay as they are.',
                  tokenBonusName: 'Name',
                  tokenBonusNameDescription:
                    'What the Tokens page calls it, such as “Halloween weekend”. Empty: a plain bonus.',
                  tokenBonusStarts: 'Starts',
                  tokenBonusStartsDescription: 'In your time zone. Empty: right away.',
                  tokenBonusEnds: 'Ends',
                  tokenBonusEndsDescription: 'In your time zone. Empty: until the bonus is set back to 0.',
                  starterSection: 'Getting Started',
                  starterEnabled: 'First-Week Tasks',
                  starterEnabledDescription:
                    'A list on the Tokens page for new accounts: link Discord (while Discord is on), create a server, start it, earn tokens once. Each pays once.',
                  starterDays: 'Days Shown',
                  starterDaysDescription: 'Days after sign-up the list is shown. 0 hides it.',
                  starterReward: 'Tokens per Task',
                  referralsSection: 'Referrals',
                  referralsEnabled: 'Referrals',
                  referralsEnabledDescription:
                    'Every account gets a link. A new account that signs up with it pays its referrer once it has earned enough tokens.',
                  referralReward: 'Tokens per Friend',
                  referralThreshold: 'Friend Earns',
                  referralThresholdDescription: 'Tokens the friend earns before the referrer is paid.',
                  referralMonthlyCap: 'Paid per Month',
                  referralMonthlyCapDescription: 'Friends paid per account in any 30 days. 0 has no limit.',
                },
                toast: {
                  updated: 'Economy settings saved.',
                },
              },
            },
            // plugged.host: docs/features/server-upgrades.md
            upgrades: {
              title: 'Server Upgrades',
              page: {
                title: 'Server Upgrades',
                form: {
                  tokens: 'Tokens',
                  days: 'Days',
                  hours: 'Hours',
                  max: 'At Most per Server',
                  maxDescription: 'How many may run at once on one server.',
                  keepAwake: 'Keep Awake',
                  keepAwakeEnabled: 'Sell Keep-Awake Passes',
                  keepAwakeEnabledDescription:
                    'While a pass runs, limbo does not stop, park or delete the server for being idle. Only sold while limbo is on.',
                  boost: 'Boost',
                  boostEnabled: 'Sell Boosts',
                  boostEnabledDescription:
                    "Memory and CPU on top of the server's own limits, outside the allowance. Only sold while the node stays under the deployment pause line with the boost.",
                  boostMemory: 'Memory (MiB)',
                  boostCpu: 'CPU (%)',
                  boostCpuDescription: '100 is one thread.',
                  extraAllocation: 'Extra Port',
                  extraAllocationEnabled: 'Sell Extra Ports',
                  extraDatabase: 'Extra Database',
                  extraDatabaseEnabled: 'Sell Extra Databases',
                  extraBackup: 'Extra Backup Slot',
                  extraBackupEnabled: 'Sell Extra Backup Slots',
                  extraDescription:
                    "One more of the server's limit while it runs. When it ends the limit goes back down; nothing is deleted.",
                  shortSubdomain: 'Short Subdomain Names',
                  shortSubdomainEnabled: 'Bigger Deposit for Short Names',
                  shortSubdomainEnabledDescription:
                    'Subdomains of 3 characters or fewer take at least this deposit, refunded on deletion like any other.',
                  shortSubdomainThree: '3 Characters (Tokens)',
                  shortSubdomainTwo: '2 Characters (Tokens)',
                  cardColor: 'Card Colour',
                  cardColorEnabled: 'Sell Card Colours',
                  cardColorEnabledDescription:
                    "A colour for the server's card in the server list, bought once per server and changed for free.",
                },
                toast: {
                  updated: 'Server upgrade settings saved.',
                },
              },
            },
            // plugged.host: the partner program (docs/features/partners.md)
            partners: {
              title: 'Partners',
              page: {
                title: 'Partner Program',
                toast: {
                  updated: 'Partner settings saved.',
                },
                form: {
                  enabled: 'Partner Program',
                  enabledDescription:
                    'Discord communities of FiveM or Minecraft servers apply on Account › Partners and earn credits every month once an administrator approves them. Needs credits and the rux bot with its application ID.',
                  minMembers: 'Minimum Members',
                  minMembersDescription:
                    'Members the Discord server needs, as Discord counts them. Checked when applying and before every payment.',
                  minCredits: 'Minimum Credits per Month',
                  minCreditsDescription: 'The lowest monthly amount neo may suggest and an administrator may set.',
                  maxCredits: 'Maximum Credits per Month',
                  maxCreditsDescription: 'The highest monthly amount neo may suggest and an administrator may set.',
                  graceDays: 'Grace Period (Days)',
                  graceDaysDescription:
                    'After a failed monthly check the payment waits this many days for a fix, then the partnership is suspended. 0 suspends at once.',
                  cooldownDays: 'Cooldown After Rejection (Days)',
                  cooldownDaysDescription:
                    'Days before someone whose application was rejected may apply again. 0 allows it at once.',
                  channelRequired: 'Channel About the Host',
                  channelRequiredDescription:
                    'Partners need a channel that @everyone can see, with “{app}” or one of the names below in its name or topic.',
                  channelNames: 'Other Channel Names',
                  channelNamesDescription:
                    'One per line, compared by letters and digits only. “{app}” is always accepted.',
                  channelLinks: 'Required Links',
                  channelLinksDescription:
                    'One per line, such as panel.example.com. When set, the channel’s topic must contain one of them. Empty: no link is needed.',
                  neoAssessment: 'neo’s Assessment',
                  neoAssessmentDescription:
                    'neo reads each application and suggests accepting or rejecting it, with a monthly amount. Administrators always decide.',
                  guidance: 'Guidance for neo',
                  guidanceDescription: 'What this panel looks for in partners, given to neo with every application.',
                },
              },
            },
            // plugged.host: neo, Pelican's neo tab (docs/features/neo.md)
            neo: {
              title: 'neo',
              page: {
                title: 'neo',
                onPanel: 'Provider settings and limits below are stored on this panel.',
                onNoprofit:
                  "Zaleris runs neo (its neo gateway secret is set in Settings › Accounts › Zaleris), with Zaleris's models and limits. The models and limits below are not used meanwhile.",
                form: {
                  panel: 'neo on This Panel',
                  enabled: 'Enable neo',
                  enabledDescription: 'Master switch. While off, neo is hidden and refuses every request.',
                  maxSteps: 'Steps per Message',
                  maxStepsDescription: 'Model calls neo may make for one message before it must answer.',
                  contextTokens: 'Context Budget (Tokens)',
                  contextTokensDescription:
                    "How much conversation is re-sent per call. Every call is charged against the user's limits.",
                  messagesPerMinute: 'Messages per Minute',
                  messagesPerMinuteDescription: 'Messages one person may send neo in a minute.',
                  toolsPerMinute: 'Tool Runs per Minute',
                  toolsPerMinuteDescription: 'Tool calls neo may run for one person in a minute.',
                  retentionDays: 'Keep Conversations (Days)',
                  retentionDaysDescription: 'Chats nobody wrote in for this many days are deleted.',
                  supportUrl: 'Human Support Link',
                  supportUrlDescription:
                    'Where neo sends people for human help, such as a Discord invite or a help page. Empty: neo gives no link.',
                  legalEmail: 'Legal Contact Email',
                  legalEmailDescription:
                    'neo gives it for legal complaints (abuse, copyright, illegal content). Empty: neo names none.',
                  privacyEmail: 'Privacy Contact Email',
                  privacyEmailDescription:
                    'neo gives it for privacy complaints and data requests. Empty: neo names none.',
                  providerDisclosure: 'AI Providers Named to Users',
                  providerDisclosureDescription:
                    'Shown in neo\'s first-use notice, such as "OpenAI and Anthropic". Empty: a general sentence about this panel\'s providers.',
                  alwaysConfirmDestructive: 'Always Ask Before Deleting or Killing',
                  alwaysConfirmDestructiveDescription:
                    'Overrides a user\'s "without asking" choice for deletes and kill.',
                  ticketSection: 'Support Tickets',
                  ticketModel: 'Model for Tickets',
                  ticketModelDescription:
                    'The model slot neo uses in tickets. Default: the model the person picked in chat, else the default model.',
                  ticketModelDefault: "Default (the chat's model)",
                  ticketModelSlot: 'Model {slot} · {label}',
                  ticketModelSlotPlain: 'Model {slot}',
                  ticketEscalationChannel: 'Escalation Discord Channel',
                  ticketEscalationChannelDescription:
                    'Where a ticket that needs a person is posted, through rux. Empty: no Discord post.',
                  ticketAllowDestructive: 'Allow Destructive Actions',
                  ticketAllowDestructiveDescription:
                    'Let neo delete files, reinstall, delete backups or kill a server in a ticket. Critical actions (deleting a server, restoring a backup) stay off.',
                  ticketMaxSteps: 'Steps per Ticket Message',
                  ticketMaxStepsDescription: 'Model calls neo may make for one ticket message.',
                  antiAltReply: 'Anti-alt appeal reply',
                  antiAltReplyDescription:
                    'Used for anti-alt reviews in tickets and chat. Markdown supported. Clear and save to restore the default.',
                  ticketInstructions: 'Extra Ticket Instructions',
                  ticketInstructionsDescription:
                    "Appended to neo's ticket prompt, for your support rules. Empty: none.",
                  providers: 'AI Providers and Limits',
                  usage: 'Usage Limits',
                  usageDescription:
                    'Usage is plain tokens (input + output) per account. Every model counts in the short and long windows below, its multiplier times its tokens. A window starts with the first message after the last one ended.',
                  gatewayEnabled: 'Gateway Enabled',
                  gatewayEnabledDescription: "Off: neo answers nothing while it runs on this panel's models.",
                  plusPercent: 'With {name} (%)',
                  plusPercentDescription:
                    'The limits of the first membership, in % of the windows below (125 = 25% more).',
                  plusplusPercent: 'With {name} (%)',
                  plusplusPercentDescription:
                    'What the second membership adds on top of {plus}: 125 on 125 makes 156% of the windows below.',
                  discordUnlinkedPercent: 'neo on Discord Without a Linked Account (% of These Limits)',
                  discordUnlinkedPercentDescription:
                    "Discord accounts nobody linked get windows of their own at this share. Linked ones use their account's limits. 0: neo answers linked accounts only.",
                  shortHours: 'Short Window (Hours)',
                  shortTokens: 'Tokens per Short Window',
                  longDays: 'Long Window (Days)',
                  longTokens: 'Tokens per Long Window',
                  tokensDescription: '0: nobody can use neo.',
                  extraEnabled: 'Sell Extra Usage for Tokens',
                  extraEnabledDescription:
                    "Once a window is used up, the chat offers one more day's worth (the long window's tokens divided by its days) on top of every running window, until it resets. Only while this panel meters neo and tokens are on.",
                  extraTokens: 'Price of One More Day (Tokens)',
                  extraTokensDescription: 'Taken from the account when the user buys it in the chat.',
                  defaultCooldown: 'Cooldown After a Failure (Seconds)',
                  defaultCooldownDescription:
                    'How long a model that failed without saying when to try again is skipped. A rejected key is skipped for 10 minutes.',
                  maxBusyWait: 'Longest Wait (Seconds)',
                  maxBusyWaitDescription:
                    'When every model is skipped for longer than this, neo reports an outage instead of asking to wait.',
                  deadline: 'Time Budget per Turn (Seconds)',
                  deadlineDescription: 'The longest one answer may take, every try included.',
                  maxConcurrent: 'Concurrent Model Calls',
                  maxConcurrentDescription: 'Model calls in flight at once, for the whole panel.',
                  toolsProbe: 'Check Tool Support',
                  toolsProbeDescription:
                    'Asks each model once (kept for 6 hours) whether the tools of a request reach it. One that drops them gets the tools described in its prompt instead.',
                  rule: {
                    supportUrl: 'A link starting with https:// or http://.',
                    email: 'An email address.',
                    endpoint: 'A public https URL.',
                    headers: 'Must be a JSON object of header names and text values.',
                    json: 'Must be a JSON object.',
                    required: 'Needed while the model is on.',
                  },
                },
                models: {
                  hint: "People pick a model in neo's chat by its label. A turn runs on the model it picked only; there is no failover to another model. Turns nobody picked a model for go to the models open to everyone, in slot order. A model that fails is skipped for a while.",
                  noProviders: 'No models yet.',
                  slotTitle: 'Model {slot}',
                  slotTitleLabel: 'Model {slot} · {label}',
                  enabled: 'Enabled',
                  label: 'Label',
                  labelDescription: "The model's name in neo's model picker.",
                  description: 'Description',
                  descriptionDescription: 'A short line under the name in the picker, such as "Smartest model".',
                  access: 'Who May Pick It',
                  accessEveryone: 'Everyone',
                  accessPlus: '{plus} (and {plusplus})',
                  accessPlusplus: '{plusplus} only',
                  driver: 'API Format',
                  driverOpenai: 'OpenAI-compatible (chat completions)',
                  driverAnthropic: 'Anthropic Messages',
                  driverGemini: 'Google AI Studio (Gemini API)',
                  model: 'Model',
                  modelDescription: 'The model name the API knows.',
                  endpoint: 'Endpoint URL',
                  endpointDescription:
                    "The API base (such as https://api.groq.com/openai/v1, or https://generativelanguage.googleapis.com/v1beta for Google AI Studio) or the full URL, public https only; the format's path is added when missing. Google AI Studio takes the model from the Model field and the key from the API Key field, never from the URL.",
                  apiKey: 'API Key',
                  apiKeyStored: 'A key is set; leave this empty to keep it.',
                  apiKeyMissing: 'Not set.',
                  apiKeyRemoved: 'The stored key is removed when you save.',
                  clearApiKey: 'Remove the Stored Key',
                  maxTokens: 'Max Output Tokens',
                  timeout: 'Timeout (Seconds)',
                  timeoutDescription: 'How long one call may take.',
                  dailyTokenCap: 'Daily Token Cap',
                  dailyTokenCapDescription: '0 = no cap. Once reached, this model is skipped until tomorrow (UTC).',
                  vision: 'Sees Images',
                  visionDescription:
                    'Screenshots go to the models that see images first; the others get a note in their place. Gemini and Claude models can, most Groq models cannot.',
                  visionAuto: 'By API format (Gemini and Anthropic yes, OpenAI-compatible no)',
                  visionYes: 'Yes',
                  visionNo: 'No',
                  multiplier: 'Usage Multiplier',
                  multiplierDescription: 'A turn on this model counts this many times its tokens.',
                  extraHeaders: 'Extra Headers (JSON Object)',
                  extraHeadersDescription:
                    'Such as {example}. Auth headers are set for you. Values of headers named like a key, token, auth, secret, cookie or session show as {mask} and are kept while they stay {mask}.',
                  extraBody: 'Extra Request Fields (JSON Object)',
                  extraBodyDescription:
                    'Such as {example}. Google AI Studio only takes generationConfig (such as {gemini}), safetySettings and cachedContent; other fields are left out there. Core fields (model, messages, tools…) cannot be overridden.',
                  add: 'Add a Model',
                },
                status: {
                  tokensToday: 'Tokens today: {tokens}.',
                  coolingDown: 'Skipped until {time} after an error ({error}).',
                  lastError: 'Last error at {time} ({error}).',
                  notUsable: 'It answers nothing until it has an endpoint, a key and a model.',
                },
                test: {
                  button: 'Test Provider {slot}',
                  saveFirst: 'Save first: the test calls the model as saved.',
                  successful: 'Provider {slot} answered in {ms} ms ({model}, {tokens} tokens).',
                  failed: 'Provider {slot} failed after {ms} ms.',
                },
                toast: {
                  updated: 'neo settings saved.',
                },
              },
            },
            updates: {
              title: 'Updates',
              page: {
                title: 'Update Settings',
                alert:
                  'Release tokens are optional. They are only needed when nodes or database agent hosts upgrade from a private fork, or when the GitHub API rate limits unauthenticated downloads. Use a fine-grained token with read-only **Contents** access to the release repository and nothing else, and give it an expiry date. The token is sent to every node or database agent host you upgrade, and only when the admin starting the upgrade can also read the panel settings.',
                form: {
                  wingsReleaseToken: 'Wings Release Token',
                  dbAgentReleaseToken: 'Database Agent Release Token',
                },
                toast: {
                  updated: 'Release tokens updated.',
                },
              },
            },
          },
        },
        announcements: {
          title: 'Announcements',
          resourceName: 'Announcement',
          tabs: {
            general: {
              page: {
                modal: {
                  delete: {
                    title: 'Confirm Announcement Deletion',
                    content: 'Are you sure you want to delete **{title}**?',
                  },
                  duplicate: {
                    content: 'Are you sure you want to duplicate **{title}**?',
                  },
                },
                form: {
                  dismissibleEnd: 'Dismissible End',
                  enabledStart: 'Enabled Start',
                  enabledEnd: 'Enabled End',
                  locations: 'Locations',
                  locationsDescription: 'Leave empty to apply to all locations.',
                  nodes: 'Nodes',
                  nodesDescription: 'Leave empty to apply to all nodes.',
                  backupConfigurations: 'Backup Configurations',
                  backupConfigurationsDescription: 'Leave empty to apply to all backup configurations.',
                  eggsPlaceholder: 'Select Eggs',
                  dismissible: 'Dismissible',
                },
                titleCreate: 'Create Announcement',
                titleUpdate: 'Update Announcement',
              },
            },
          },
          enum: {
            announcementType: {
              info: 'Info',
              success: 'Success',
              warning: 'Warning',
              error: 'Error',
              message: 'Long message',
            },
          },
        },
        // plugged.host
        abuse: {
          title: 'Abuse',
          enum: {
            status: {
              open: 'Open',
              actioned: 'Suspended',
              dismissed: 'Dismissed',
              resolved: 'Resolved',
            },
            priority: {
              urgent: 'Neo · Urgent',
              routine: 'Neo · Routine',
              uncertain: 'Neo · Uncertain',
            },
            severity: {
              critical: 'Critical',
              review: 'Review',
            },
          },
          page: {
            allStatuses: 'All statuses',
            column: {
              target: 'Server / Node',
              category: 'Category',
              severity: 'Severity',
              summary: 'Summary',
              lastSeen: 'Last Seen',
            },
            detail: {
              egg: 'Egg',
              rule: 'Rule',
              hits: 'Times Seen',
              firstSeen: 'First Seen',
              action: 'Action',
              evidence: 'Evidence',
            },
            button: {
              scan: 'Scan a Server',
              resolve: 'Resolve',
              dismiss: 'Dismiss',
            },
            modal: {
              dismiss: {
                title: 'Dismiss Finding',
                content:
                  'Dismiss this finding as a false positive? It stays dismissed when it is seen again, and a server suspended for abuse is no longer deleted. Unsuspend the server if it should run again.',
              },
              scan: {
                title: 'Scan a Server',
                content:
                  'Runs the full check on one server now: its startup values, its files and its console. What it finds is recorded like the scheduled scan, but nothing is suspended.',
                run: 'Scan',
                running:
                  'The scan is taking longer and keeps running. Its findings appear in the list when it is done.',
                clean: 'Nothing found.',
                unreachable: "The server's node did not answer, so only its startup values were checked.",
              },
            },
            toast: {
              dismissed: 'Finding dismissed.',
              resolved: 'Finding resolved.',
            },
          },
        },
        // plugged.host: Admin › Partners (docs/features/partners.md)
        partners: {
          title: 'Partners',
          enum: {
            status: {
              pending: 'Pending',
              approved: 'Partner',
              paused: 'Paused',
              suspended: 'Suspended',
              rejected: 'Rejected',
              revoked: 'Revoked',
              withdrawn: 'Withdrawn',
              partners: 'All partnerships',
              failing: 'Failing check',
            },
            problem: {
              botMissing: 'Bot not in the server',
              tooFewMembers: 'Too few members',
              notAdmin: 'Neither owner nor administrator',
              channelMissing: 'No channel about the host',
              channelHidden: 'Channel hidden from @everyone',
              channelLink: 'Link missing from the channel topic',
            },
            standing: {
              owner: 'Owner',
              administrator: 'Administrator',
              member: 'Member without Administrator',
              absent: 'Not in the server',
            },
            assessmentError: {
              off: 'neo is off',
              unavailable: 'neo was unavailable',
              busy: 'neo was busy',
              unreadable: 'neo’s answer could not be read',
            },
          },
          page: {
            allStatuses: 'All statuses',
            column: {
              server: 'Discord Server',
              applicant: 'Applicant',
              members: 'Members',
              neo: 'neo',
              credits: 'Credits / Month',
            },
            neo: {
              accept: 'Accept, {credits}/month',
              reject: 'Reject',
              waiting: 'Assessing…',
              none: 'No assessment',
            },
            button: {
              approve: 'Approve',
              saveCredits: 'Save',
              revoke: 'Revoke',
              pause: 'Pause Payments',
              reject: 'Reject',
              recheck: 'Check Again',
              credits: 'Change Credits',
              resume: 'Resume Payments',
            },
            toast: {
              rechecked: 'Checked again.',
              creditsChanged: 'Monthly credits changed.',
              approved: 'Partnership approved and the first month paid.',
              revoked: 'Partnership revoked.',
              paused: 'Payments paused.',
              rejected: 'Application rejected.',
              resumed: 'Payments resumed.',
            },
            modal: {
              approve: {
                title: 'Approve {server}',
                content:
                  'Credits are paid every month, the first month right away. neo’s suggestion is filled in; the amount is yours to decide.',
              },
              credits: {
                title: 'Monthly credits of {server}',
                content: 'From the next payment on.',
              },
              reject: {
                title: 'Reject {server}',
                content: 'The applicant sees the reason and can apply again after the cooldown.',
              },
              revoke: {
                title: 'Revoke the partnership of {server}',
                content: 'The monthly payments stop. Credits already paid are kept. The partner sees the reason.',
              },
              pause: {
                title: 'Pause the payments of {server}',
                content:
                  'Nothing is paid until you resume; the months in between are not paid later. The partner sees the reason.',
              },
              creditsLabel: 'Credits per Month',
              reasonLabel: 'Reason',
              reasonHint: 'Shown to the applicant.',
            },
            detail: {
              server: 'Discord Server',
              guildId: 'Server ID',
              invite: 'Invite',
              members: 'Members',
              membersValue: '{members} members, {online} online ({share})',
              serverCreated: 'Created',
              boosts: 'Boosts',
              boostsValue: 'Level {level}, {boosts} boosts',
              verification: 'Verification Level',
              features: 'Features',
              standing: 'Applicant in the Server',
              channel: 'Channel About the Host',
              channelNone: 'None found',
              checked: 'Checked',
              problems: 'Problems',
              serverDescription: 'Server Description',
              application: 'Application',
              applicant: 'Applicant',
              accountSince: 'Account Since',
              discordId: 'Discord ID',
              game: 'Game',
              servers: 'Servers Here',
              neo: 'neo',
              neoSuggested: 'Suggests {credits} credits a month',
              neoModel: 'Model: {model}',
              neoOnlySuggests: 'neo only suggests. Nothing is paid until an administrator approves.',
              decision: 'Decision',
              decided: 'Decided',
              reason: 'Reason',
              partnerSince: 'Partner Since',
              monthly: 'Credits per Month',
              nextPayment: 'Next Payment',
              suspendAfter: 'Suspended After',
              payments: 'Payments ({total} credits in total)',
            },
          },
        },
        // plugged.host: Admin › Tickets (docs/features/tickets.md)
        tickets: {
          title: 'Tickets',
          filter: {
            status: 'All statuses',
            category: 'All categories',
          },
          table: {
            subject: 'Subject',
            user: 'Account',
            category: 'Category',
            status: 'Status',
            assigned: 'Assigned',
            updated: 'Last update',
          },
          thread: {
            title: 'Ticket',
            assigned: 'Assigned to {name}',
            unassigned: 'Unassigned',
            status: 'Status',
            priority: 'Priority',
            assign: 'Assign to me',
            unassign: 'Unassign',
            reply: 'Reply as staff',
            send: 'Send reply',
            deleteTitle: 'Delete ticket',
            deleteBody: 'This deletes the ticket, its thread and its attachments for good.',
            thinking: 'neo is writing…',
          },
          priority: {
            low: 'Low',
            normal: 'Normal',
            high: 'High',
          },
        },
        // plugged.host: Admin › Suggestions (docs/features/suggestions.md)
        suggestions: {
          title: 'Suggestions',
          filter: {
            status: 'All statuses',
            serverType: 'All server types',
          },
          table: {
            title: 'Idea',
            author: 'Author',
            type: 'Server type',
            votes: 'Votes',
            status: 'Status',
            created: 'Created',
          },
          edit: {
            title: 'Edit idea',
            status: 'Status',
            changelog: 'Changelog entry',
            changelogHint: 'Shown on the board when the idea is shipped.',
          },
          merge: {
            title: 'Merge duplicate',
            body: 'Move the votes of “{title}” to another idea and hide it from the board.',
            target: 'Merge into',
            button: 'Merge',
          },
          delete: {
            title: 'Delete idea',
            body: 'Delete “{title}” with its votes? This cannot be undone.',
          },
          toast: {
            updated: 'Idea updated.',
            merged: 'Idea merged.',
            deleted: 'Idea deleted.',
          },
        },
        // plugged.host
        status: {
          title: 'Status',
          label: {
            allComponents: 'All components',
          },
          tabs: {
            incidents: {
              title: 'Incidents',
              page: {
                column: {
                  impact: 'Impact',
                  components: 'Components',
                  started: 'Started',
                  resolved: 'Resolved',
                },
                button: {
                  postUpdate: 'Post Update',
                },
                form: {
                  componentsDescription: 'Leave empty for all components.',
                  message: 'Message',
                  messageDescription: 'The first update, shown on the status page.',
                  statusDescription: 'Resolved closes the incident.',
                },
                modal: {
                  create: {
                    title: 'Create Incident',
                  },
                  update: {
                    title: 'Post Update',
                  },
                  delete: {
                    title: 'Confirm Incident Deletion',
                    content: 'Are you sure you want to delete **{title}**? It disappears from the status page.',
                  },
                },
                toast: {
                  created: 'Incident created.',
                  updated: 'Update posted.',
                  deleted: 'Incident deleted.',
                },
              },
            },
            components: {
              title: 'Components',
              page: {
                column: {
                  published: 'Published',
                  sort: 'Sort Order',
                  checked: 'Last Checked',
                },
                empty: 'No components yet. Turn on the status page in Admin › Settings › General › Status Page.',
                form: {
                  labelNode: "A node's name is its name on the status page.",
                  publishedDescription: 'Listed on the status page. Checks keep running either way.',
                  sortDescription: 'Lowest first, after the website and the panel.',
                },
                modal: {
                  edit: {
                    title: 'Edit {label}',
                  },
                },
                toast: {
                  updated: 'Component updated.',
                },
              },
            },
            overrides: {
              title: 'Overrides',
              page: {
                column: {
                  component: 'Component',
                  starts: 'Starts',
                  ends: 'Ends',
                  active: 'Active',
                },
                form: {
                  noteDescription: 'Shown on the status page next to the component.',
                  startsDescription: 'Empty: from now.',
                  endsDescription: 'Empty: until it is deleted.',
                },
                modal: {
                  create: {
                    title: 'Create Override',
                  },
                  delete: {
                    title: 'Confirm Override Deletion',
                    content: 'Are you sure you want to delete the override of **{component}**?',
                  },
                },
                toast: {
                  created: 'Override created.',
                  deleted: 'Override deleted.',
                },
              },
            },
          },
          enum: {
            componentKind: {
              site: 'Website',
              panel: 'Panel',
              node: 'Node',
            },
            componentStatus: {
              operational: 'Operational',
              degraded: 'Degraded',
              maintenance: 'Maintenance',
              partialOutage: 'Partial Outage',
              majorOutage: 'Major Outage',
              offline: 'Offline',
              unknown: 'Unknown',
            },
            incidentImpact: {
              minor: 'Minor',
              major: 'Major',
              critical: 'Critical',
              maintenance: 'Maintenance',
            },
            incidentStatus: {
              investigating: 'Investigating',
              identified: 'Identified',
              monitoring: 'Monitoring',
              resolved: 'Resolved',
            },
          },
        },
        assets: {
          title: 'Assets',
          button: {
            newDirectory: 'New Directory',
            upload: 'Upload',
            copyLink: 'Copy Link',
          },
          quickAction: {
            uploadFiles: 'Upload Assets',
            parentDirectory: 'Go to Parent Directory',
            deleteSelection: 'Delete Selection',
          },
          dropzone: {
            title: 'Drop files or folders here to upload',
            subtitle: 'Release to start uploading',
          },
          toast: {
            assetDeleted: 'Asset deleted.',
            assetsDeleted: '{assets} deleted.',
          },
          modal: {
            createDirectory: {
              title: 'New Directory',
              createdAs: 'Will be created at ',
            },
            deleteAssets: {
              title: 'Confirm Asset Deletion',
              content: 'Are you sure you want to delete `{count}` assets?',
            },
            deleteAsset: {
              title: 'Delete Asset',
              content: 'Are you sure you want to delete this asset? This action cannot be undone.',
            },
          },
        },
        extensions: {
          empty: {
            title: 'No Extensions Installed',
            description:
              'This panel runs without any extensions. Drop an extension file onto this page to install one.',
            descriptionDisabled:
              'This panel runs without any extensions. Extension management has been disabled, so none can be installed.',
          },
          title: 'Extensions',
          unknownExtension: 'Unknown Extension',
          alert: {
            heavyImageMissing:
              "You don't seem to be using the heavy image required to install extensions, see [here]({docsUrl}) on how to switch to it.",
            supervisorUnreachable: {
              title: 'The extension supervisor is not answering',
              content:
                'Extensions cannot be built until it does, and the panel is serving whichever binary it started with. Check the container logs.',
            },
            buildFailed: {
              title: 'The last extension build failed',
              content:
                'These extensions are not built again until they change, or until you retry the build explicitly.',
              failedExtensions: 'The build failed in {extensions}. Update or remove them, then retry the build.',
            },
            startFailed: {
              title: 'Some extensions failed to start',
              content:
                'They crashed while starting, or their routes or CLI commands conflict with the panel or another extension, so they are not running. Update or remove them, then restart the panel.',
            },
            pendingRestart: {
              title: 'Some extensions were enabled or disabled',
              content: 'The panel picks up the change the next time it starts.',
            },
            versionMismatch: {
              title: 'The panel is serving a build for a different version',
              content:
                'The running panel is version {runningVersion}, but extension builds target version {targetVersion}. Extensions you install need to be compatible with {targetVersion}.',
            },
          },
          button: {
            viewBuildLogs: 'View build logs',
            install: 'Install extension',
            rebuild: 'Rebuild extensions',
            retryBuild: 'Retry build',
            cancelBuild: 'Cancel build',
            configure: 'Configure',
            restart: 'Restart the panel',
            back: 'Back to Extensions',
            accept: 'Accept',
            decline: 'Decline',
          },
          tooltip: {
            building: 'The panel is currently building extension code. Please wait.',
            noPendingBuild: 'No pending extensions to build.',
            cancelling: 'The build stops once its current step ends.',
            noBackend: 'Backend extension is required to configure this extension.',
            noConfigurationPage: 'This extension does not have a configuration page defined.',
            extensionDisabled: 'This extension is disabled, its frontend is not loaded.',
            removeExtension: 'Remove extension',
            enableExtension: 'Enable extension',
            disableExtension: 'Disable extension',
          },
          phase: {
            queued: 'Queued…',
            preparing: 'Preparing…',
            clearing: 'Clearing extensions…',
            adding: 'Adding extensions ({done}/{total})…',
            resync: 'Resolving dependencies…',
            stagingTranslations: 'Staging translations…',
            compiling: 'Compiling…',
            verifying: 'Verifying…',
            installing: 'Installing…',
            restarting: 'Restarting the panel…',
          },
          badge: {
            frontendMissing: 'Frontend missing',
            backendMissing: 'Backend missing',
            pendingBuild: 'Pending build',
            buildFailed: 'Build failed',
            startFailed: 'Failed to start',
            pendingRemoval: 'Pending removal',
            pendingRestart: 'Pending restart',
            disabled: 'Disabled',
            processing: 'Processing',
          },
          card: {
            version: 'Version',
            authors: 'Authors',
          },
          section: {
            pendingExtensions: 'Pending extensions',
            noPendingExtensions: 'No pending extensions.',
          },
          dropzone: {
            title: 'Drop some files here to install as Extensions',
            subtitle: 'Release to start installing',
          },
          toast: {
            buildStarted: 'Extension rebuild started successfully.',
            buildCompleted: 'Extension build completed. You may need to refresh the page.',
            buildFailed: 'Extension build failed: {reason}',
            cancelRequested: 'Cancel requested. The build stops once its current step ends.',
            added: 'Extension `{packageName}` added successfully.',
            removed: 'Extension `{packageName}` removed successfully.',
            enabled: 'Extension `{packageName}` is enabled again once the panel restarts.',
            disabled: 'Extension `{packageName}` is disabled once the panel restarts.',
            restarting: 'The panel is restarting.',
          },
          notFound: {
            title: 'Extension Not Found',
            content: 'Extension with package name "{packageName}" not found.',
          },
          configure: {
            title: 'Configure {packageName}',
            noConfigurationPage: 'This extension does not have a configuration page.',
          },
          modal: {
            buildLogs: {
              title: 'Build Logs',
              empty: 'No logs found.',
            },
            license: {
              title: 'License agreement',
              description:
                'The extension `{packageName}` requires you to accept the following license before it can be installed.',
            },
            remove: {
              title: 'Remove extension',
              content: 'Are you sure you want to remove the extension `{packageName}`? This action cannot be undone.',
              form: {
                removeMigrations: 'Do you want to remove & rollback the database migrations of this extension?',
              },
            },
          },
        },
        users: {
          title: 'Users',
          resourceName: 'User',
          externalIdLookup: {
            button: 'Find by External ID',
            modal: {
              title: 'Look Up by External ID',
              form: {
                externalIdPlaceholder: 'e.g. my-user-001',
                search: 'Search',
              },
              result: {
                title: 'User Found',
                username: 'Username',
                email: 'Email',
                role: 'Role',
                viewUser: 'View User',
              },
              notFound: 'No user found with that external ID.',
            },
          },
          tooltip: {
            admin: 'Admin',
            twoFactorEnabled: '2FA Enabled',
            twoFactorDisabled: '2FA Disabled',
          },
          table: {
            columns: {
              discord: 'Discord',
              role: 'Role',
            },
          },
          tabs: {
            general: {
              page: {
                tooltip: {
                  cannotImpersonateSelf: 'You cannot impersonate yourself.',
                },
                button: {
                  sendPasswordResetEmail: 'Send Password Reset Email',
                  verifyEmail: 'Mark Email Verified',
                  impersonate: 'Impersonate',
                },
                form: {
                  admin: 'Admin',
                  adminDescription: 'Admin users have full, unrestricted access to everything on the panel.',
                  frozen: 'Frozen',
                  frozenDescription: 'Frozen users cannot make any changes to their account information.',
                  suspended: 'Suspended',
                  suspendedDescription: 'Suspended users cannot access the panel in any meaningful way.',
                  role: 'Role',
                  identityLocked: 'Managed on Zaleris, where this user signs in.',
                },
                modal: {
                  delete: {
                    title: 'Confirm User Deletion',
                    content: 'Are you sure you want to delete **{username}**?',
                    deleteServers: 'Delete their servers too',
                    deleteServersDescription:
                      'Deletes every server this user owns, with its files, before the user. Without this, a user who owns servers cannot be deleted.',
                    forceDescription: "Delete the servers from the panel even when their node can't be reached.",
                  },
                  grantAdmin: {
                    title: 'Confirm Admin Access',
                    content:
                      'Are you sure you want to grant **{username}** admin access? This account will have full, unrestricted access to everything on the panel.',
                  },
                  verifyEmail: {
                    title: 'Mark Email Verified',
                    content: 'Are you sure you want to mark **{email}** as verified without confirmation?',
                    toast: {
                      verified: 'Email marked as verified.',
                    },
                  },
                  disableTwoFactor: {
                    title: 'Disable User Two Factor',
                    content: 'Are you sure you want to remove the two factor of **{username}**?',
                    toast: {
                      disabled: 'User two factor disabled.',
                    },
                  },
                  sendPasswordResetEmail: {
                    title: 'Send Password Reset Email',
                    content: 'Are you sure you want to send a password reset email to **{email}**?',
                    toast: {
                      sent: 'Password reset email sent.',
                    },
                  },
                },
                titleCreate: 'Create User',
                titleUpdate: 'Update User',
              },
            },
            servers: {
              title: 'Servers',
              page: {
                title: 'User Servers',
                showOwnedOnly: "Only show users' owned servers",
              },
            },
            oauthLinks: {
              title: 'OAuth Links',
              page: {
                title: 'User OAuth Links',
                toast: {
                  added: 'OAuth Link added.',
                  removed: 'OAuth Link removed.',
                },
                modal: {
                  add: {
                    title: 'Add OAuth Link',
                    form: {
                      oauthProvider: 'OAuth Provider',
                    },
                  },
                  delete: {
                    title: 'Confirm OAuth Link Deletion',
                    content: 'Are you sure you want to delete the **{provider}** connection from **{username}**?',
                  },
                },
              },
            },
            activity: {
              title: 'Activity',
              page: {
                title: 'User Activity',
              },
            },
            // plugged.host
            economy: {
              title: 'Economy',
              page: {
                title: 'Credits, Tokens and Memberships',
                summary: '{credits} credits, {tokens} tokens ({earned} earned).',
                noprofit: 'Credits and the Resource Store are Zaleris’s: change credits there.',
                noprofitSent:
                  'Credits and the Resource Store are Zaleris’s: a credit change made here is sent to the account there.',
                plusLapsed: '{name} not running; first bought',
                noPlus: 'No {name}.',
                plusplusRuns: '{name} runs until',
                bundlePlusRuns: '{plus} included with their {name} until',
                bundleSetThere: 'set by that panel',
                autoRenew: 'renews automatically',
                noPlusplus: 'No {name} running ({purchases} bought so far).',
                extras: 'Bought in the Resource Store: {cpu}% CPU, {memory} memory, {disk} disk.',
                // plugged.host: referrals (docs/features/referrals.md)
                referredBy: 'Brought by {username}.',
                notReferred: 'Signed up without a referral link.',
                referred: 'Accounts brought: {count} ({paid} paid for).',
                balances: 'Change Balances',
                addCredits: 'Add Credits',
                addTokens: 'Add Tokens',
                addDescription: 'A negative number takes some away.',
                reason: 'Reason',
                reasonDescription: 'Shown in the user’s history.',
                memberships: 'Memberships',
                plusplusUntil: '{name} Until',
                setPlusplus: 'Set End',
                endPlusplus: 'End {name} Now',
                creditHistory: 'Credit History',
                tokenHistory: 'Token History',
                toast: {
                  updated: 'Saved.',
                },
              },
            },
          },
        },
        locations: {
          title: 'Locations',
          resourceName: 'Location',
          tabs: {
            general: {
              page: {
                form: {
                  flag: 'Flag',
                  tier: 'Tier',
                  tierDescription:
                    'The plan tier a player needs to put servers here, such as plus or premium. Empty: every player.',
                  sort: 'Sort Order',
                  sortDescription: 'Locations with a lower number are listed first.',
                  public: 'Public',
                  publicDescription:
                    'Players can pick public locations for their servers; admins can always use every location.',
                },
                modal: {
                  delete: {
                    title: 'Confirm Location Deletion',
                  },
                },
                titleCreate: 'Create Location',
                titleUpdate: 'Update Location',
              },
            },
            databaseHosts: {
              title: 'Database Hosts',
              page: {
                title: 'Location Database Hosts',
                toast: {
                  created: 'Location database host created.',
                  deleted: 'Location database host deleted.',
                },
                modal: {
                  create: {
                    title: 'Create Location Database Host',
                  },
                  delete: {
                    title: 'Confirm Location Database Host Deletion',
                    content: 'Are you sure you want to delete the database host **{name}** from **{location}**?',
                  },
                },
              },
            },
            databaseAgentHosts: {
              title: 'Database Agent Hosts',
              page: {
                title: 'Location Database Agent Hosts',
                toast: {
                  created: 'Location database agent host created.',
                  deleted: 'Location database agent host deleted.',
                },
                modal: {
                  create: {
                    title: 'Create Location Database Agent Host',
                  },
                  delete: {
                    title: 'Confirm Location Database Agent Host Deletion',
                    content: 'Are you sure you want to delete the database agent host **{name}** from **{location}**?',
                  },
                },
              },
            },
            nodes: {
              title: 'Nodes',
              page: {
                title: 'Location Nodes',
              },
            },
          },
        },
        // plugged.host
        plans: {
          title: 'Plans',
          resourceName: 'Plan',
          titleCreate: 'Create Plan',
          titleUpdate: 'Update {name}',
          // plugged.host: docs/features/dedicated.md
          dedicatedTitle: 'Paid Plans',
          dedicatedSubtitle:
            'Sizes for paid servers an admin makes on Admin › Servers › Create, with CPU threads and memory of their own on dedicated nodes. Players never see these plans: they build their own size on the Paid page, priced in Admin › Settings › Hosting › Paid Servers.',
          titleCreateDedicated: 'Create Paid Plan',
          table: {
            cpu: 'CPU',
            public: 'Public',
            threads: 'CPU Threads',
            threadsValue: '{threads} threads',
          },
          form: {
            cpu: 'CPU (%)',
            cpuDescription: 'Percent of one CPU thread: 100 is one thread, 200 two.',
            threads: 'CPU Threads',
            threadsDescription: 'Threads of its own: the panel pins the server to free whole cores of the node.',
            sort: 'Sort Order',
            sortDescription: 'Order on the create page, lowest first.',
            public: 'Public',
            publicDescription: 'Players can pick this plan when they create a server.',
            locations: 'Locations',
            locationsDescription: 'Where its servers can go. Empty: any location with a dedicated node.',
            nodes: 'Nodes',
            nodesDescription: 'Only these dedicated nodes. Empty: every dedicated node of the locations.',
          },
          modal: {
            delete: {
              title: 'Delete Plan',
            },
          },
        },
        domains: {
          title: 'Domains',
          description: 'Server subdomains are made under these domains, as DNS records in their Cloudflare zones.',
          noToken: 'Set the Cloudflare token first, then add the domains its zones belong to.',
          settingsLink: 'Subdomain settings',
          empty: 'No domains yet.',
          table: {
            name: 'Domain',
            zone: 'Cloudflare Zone',
            subdomains: 'Subdomains',
            created: 'Added',
          },
          zone: {
            linked: 'Linked',
            missing: 'Not found',
          },
          button: {
            add: 'Add Domain',
            sync: 'Look Up the Zone Again',
            delete: 'Delete',
          },
          create: {
            title: 'Add Domain',
            name: 'Domain',
            nameDescription: 'As its Cloudflare zone is named. The token must see that zone.',
            button: 'Add',
          },
          delete: {
            title: 'Delete Domain',
            body: 'Delete {name}?',
            bodyWithSubdomains:
              'Delete {name} and its {count} subdomains? Their DNS records are removed and their tokens go back to the server owners.',
          },
          toast: {
            created: '{name} added.',
            synced: 'The zone of {name} is linked.',
            deleted: '{name} deleted.',
          },
        },
        // plugged.host
        adBanners: {
          title: 'Sponsored Banners',
          resourceName: 'Sponsored Banner',
          titleCreate: 'Create Sponsored Banner',
          titleUpdate: 'Update {name}',
          table: {
            advertiser: 'Advertiser',
            placement: 'Placement',
            size: 'Image',
            live: 'Showing',
            clicks: 'Clicks',
          },
          placement: {
            slot: 'Ad Slots',
            top: 'Top of Every Page',
          },
          form: {
            advertiser: 'Advertiser',
            link: 'Link',
            linkDescription: 'Where a click goes. HTTPS only.',
            placement: 'Placement',
            placementDescription:
              "Ad slots: in place of an ad of the image's size. Top: above every page that shows ads, as wide as the page allows.",
            active: 'Active',
            activeDescription: 'An inactive banner never shows.',
            starts: 'Starts',
            ends: 'Ends',
            endsDescription: 'Empty: it runs until it is turned off.',
          },
          modal: {
            delete: {
              title: 'Delete Sponsored Banner',
            },
          },
          image: {
            title: 'Image',
            slotSizes:
              'For ad slots: 728×90, 468×60, 320×50, 300×250, 160×600 or 160×300 pixels, or twice one of them for sharp screens. PNG, JPEG, WebP or GIF, up to 4 MB.',
            topSizes:
              'Any size: it shows as wide as the page allows, up to its own width. PNG, JPEG, WebP or GIF, up to 4 MB.',
            size: '{width}×{height} pixels.',
            shownAt: 'Shown at {width}×{height}.',
            noSlot: 'This size fits no ad slot, so the banner does not show.',
            none: 'No image yet: the banner shows once it has one.',
            upload: 'Upload an Image',
            afterCreate: 'The image is added after the banner is created.',
            toast: {
              updated: 'Image updated.',
            },
          },
        },
        nodes: {
          title: 'Nodes',
          resourceName: 'Node',
          pairing: {
            quick: {
              // plugged.host
              title: 'Quick setup',
              help: 'Use a fresh Debian or Ubuntu host with a DNS-only record. Allow TCP 80, 8080 and 2022, plus TCP/UDP 25500–25599. Check the suggested location.',
              domain: 'Domain',
              invalid: 'Enter just the hostname, e.g. node.example.com.',
              empty: 'Create a public location first.',
              https: 'Open the panel over HTTPS.',
              create: 'Add node and get command',
              run: 'Run as root within 30 minutes. This single-use command installs Docker, Wings and a TLS certificate. Keep it private. Waiting for Wings…',
              copy: 'Copy command',
              refresh: 'Generate another command',
              ready: 'Node ready – open node',
            },
            mode: {
              pair: 'Pair a Waiting Node',
              manual: 'Set Up Manually',
            },
            title: 'Pair with Wings',
            description:
              'Start wings without a configuration file and it waits to be paired. The pairing code is printed in its logs (`journalctl -u wings` or `docker compose logs wings`).',
            form: {
              address: 'Node Address',
              addressDescription: 'The address the panel uses to reach wings, including the port.',
              pairingCode: 'Pairing Code',
              pairingCodeDescription: 'Printed in the wings logs while it waits to be paired.',
              panelUrl: 'Panel URL',
              panelUrlDescription: 'Optional override, e.g. the closest region.',
            },
            section: {
              allocations: 'Allocations',
              advanced: 'Advanced',
            },
            probe: {
              title: 'Wings {version} is waiting to be paired',
              resources: '{cores} CPU cores, {memory} memory, {disk} disk ({architecture})',
              dockerAvailable: 'Docker {version} is reachable.',
              dockerUnavailable: 'Docker is not reachable. Wings will not be able to start servers until it is.',
              container:
                'Wings runs in a container, so it cannot see the host network interfaces. Enter the allocation IP yourself.',
            },
            enrollment: {
              description: 'Run this on the node. The code works once and expires after 30 minutes.',
            },
            button: {
              connect: 'Connect',
              change: 'Change',
              pair: 'Pair',
              createAndPair: 'Create & Pair',
              generateCommand: 'Generate Enrollment Command',
            },
            status: {
              waiting: 'Waiting for wings to connect...',
              connected: 'Wings {version} is connected.',
              timeout: 'Wings has not come online yet. Check its logs on the node.',
            },
            toast: {
              pairFailed: 'The node was created, but pairing failed: {error}',
            },
          },
          tabs: {
            overview: {
              title: 'Overview',
              page: {
                title: 'Node Overview',
                card: {
                  nodeDetails: 'Node Details',
                  systemInfo: 'System Information',
                },
                label: {
                  url: 'Internal URL',
                  sftpAddress: 'SFTP Address',
                  createdAt: 'Created',
                  inheritedFromLocation: 'Inherited from Location',
                  none: 'None',
                  wingsVersion: 'Wings Version',
                  memory: 'Memory',
                  servers: 'Servers',
                  architecture: 'Architecture',
                  kernelVersion: 'Kernel Version',
                  unavailable: 'Unavailable',
                },
                badge: {
                  updateAvailable: 'Update Available',
                  latestVersionUnknown: 'Latest Version Unknown',
                },
              },
            },
            general: {
              page: {
                tooltip: {
                  allInOneNode: 'All-in-One Node',
                  errorWhileFetchingVersion: 'Error while fetching version',
                  updateAvailable: '{version} (Update Available)',
                  latestVersionUnknown: '{version} (Latest Version Unknown)',
                  useWingsProxyUrl: 'Use Wings Proxy URL',
                },
                form: {
                  urlDescription: 'Used for internal communication with the node.',
                  publicUrlDescription: 'Used for websocket connections and downloads.',
                  backupConfigurationPlaceholder: 'Inherit from Location',
                  memoryDescription: 'The total memory available for servers on this node.',
                  diskDescription: 'The total disk available for servers on this node.',
                  unlimitedTooltip: '0 will not set a limit.',
                  cpuModel: 'CPU',
                  cpuModelDescription:
                    'The processor the public status page names, such as Xeon E5-2651 v3. Empty names none.',
                  memoryType: 'Memory Type',
                  memoryTypeDescription: 'The memory the public status page names, such as DDR4. Empty names none.',
                  srvTarget: 'SRV Target',
                  srvTargetDescription:
                    "The host name that server subdomains' SRV records point to. Empty uses the node's address.",
                  deploymentPaused: 'Deployment Paused',
                  deploymentPausedDescription: 'A paused node takes no new servers until it is unpaused.',
                  role: 'Role',
                  roleDescription:
                    "Game nodes take players' servers. Internal nodes are only used by admins and are never picked for players. A limbo node keeps the servers that were parked on it until they are restored, and takes nothing new. A dedicated node only takes servers of dedicated plans, each pinned to CPU threads of its own, and never hands out more memory than it has.",
                  roleGame: 'Game',
                  roleInternal: 'Internal',
                  roleLimbo: 'Limbo',
                  roleDedicated: 'Dedicated',
                  tags: 'Tags',
                  tagsDescription:
                    'Short labels for grouping nodes, such as nvme or ddos-protected: letters, digits, dashes, underscores and dots.',
                },
                section: {
                  connection: 'Connection',
                  options: 'Options',
                },
                button: {
                  resetToken: 'Reset Token',
                  updateConfig: 'Update Config',
                },
                toast: {
                  tokenReset: 'Node token reset.',
                },
                alert: {
                  noLocations:
                    'You need to create at least one location before you can create nodes. Locations help organize your nodes geographically or logically.',
                  urlMissingPort:
                    'No port specified. The panel will connect to this node on port {port}. Wings listens on port {wingsPort} by default, so add it to the URL unless a reverse proxy on port {port} forwards to wings.',
                },
                titleCreate: 'Create Node',
                titleUpdate: 'Update Node',
              },
            },
            configuration: {
              title: 'Configuration',
              page: {
                title: 'Configuration',
                section: {
                  initialSetup: 'Initial Setup',
                  liveConfiguration: 'Live Configuration',
                },
                step: {
                  settings: 'Settings',
                  install: 'Apply Configuration',
                  verify: 'Verify Connection',
                },
                description: {
                  placeFile: 'Place this into the configuration file at `/etc/pterodactyl/config.yml` or run',
                  settings: 'These values are used to generate the wings configuration below.',
                  verify: 'Checks that both the panel (backend) and your browser (frontend) can reach wings.',
                },
                tooltip: {
                  copyCommand: 'Copy command',
                },
                form: {
                  panelUrl: 'Panel URL',
                  panelUrlDescription: 'The URL wings uses to reach this panel.',
                  apiPort: 'API Port',
                  apiPortDescription: 'The port wings listens on.',
                  sftpPortDescription: 'The port the wings SFTP server listens on.',
                },
                button: {
                  save: 'Save Configuration',
                  reveal: 'Reveal Configuration',
                  verify: 'Verify Connection',
                },
                alert: {
                  couldNotReach: 'Could not reach the node: {error}',
                  integratedNode:
                    'This node runs inside the panel. Its identity, panel URL and API bind settings are rewritten every time the panel starts, so changes to those are not kept. Everything else you change here is.',
                  tokenWarning: 'The configuration below contains the node token. Reveal it only when needed.',
                  portMismatch:
                    'The node URL points at port {connectPort}, but this configuration makes wings listen on port {apiPort}. Unless a reverse proxy forwards port {connectPort} to wings, the panel will not be able to reach the node.',
                  verifyBackend: 'Backend to Wings',
                  verifyFrontend: 'Frontend to Wings',
                  verifyNotTested: 'Not tested yet.',
                  verifySuccess: 'Connection established. Wings {version} responded.',
                  verifyFailed: 'The panel could not reach the node: {error}',
                  verifyFrontendFailed:
                    'Your browser could not reach the node: {error}. The console, downloads and uploads depend on this connection. Check the (public) URL, TLS certificate and firewall.',
                },
                toast: {
                  applied: 'Configuration applied successfully.',
                  submittedNotApplied: 'Configuration was submitted but not applied.',
                  invalidYaml: 'Invalid YAML: {error}',
                },
              },
            },
            statistics: {
              title: 'Statistics',
              page: {
                title: 'Node Statistics',
                card: {
                  graphs: 'Graphs',
                },
                toast: {
                  connectionLost: 'Lost connection to the node statistics stream.',
                },
                label: {
                  memory: 'Memory',
                  disk: 'Disk',
                  cpuThreads: '{model} ({threads} threads)',
                  usedByWings: '{size} used by Wings',
                  networkIn: 'In: {in}',
                  networkOut: 'Out: {out}',
                },
                chart: {
                  diskIo: 'Disk I/O',
                  networkTraffic: 'Network Traffic',
                  diskRead: 'Disk Read',
                  diskWrite: 'Disk Write',
                  networkInLabel: 'Network In',
                  networkOutLabel: 'Network Out',
                },
                telemetry: {
                  title: 'Health and History',
                  empty: 'No samples yet. The panel checks every node once a minute.',
                  range: {
                    hour: '1 hour',
                    day: '24 hours',
                    week: '7 days',
                  },
                  status: {
                    answering: 'Answering',
                    refused: 'Wings not listening',
                    unreachable: 'Unreachable',
                  },
                  label: {
                    status: 'Status',
                    responseTime: 'Response Time',
                    pressure: 'Pressure (5 min)',
                    failures: 'Missed Checks in a Row',
                    load: 'Load (1 min)',
                    serversRunning: 'Servers Running',
                    lastReachable: 'Last Answered',
                    sampled: 'Last Check',
                  },
                  chart: {
                    disk: 'Disk Usage',
                    responseTime: 'Response Time',
                  },
                  value: {
                    milliseconds: '{ms} ms',
                  },
                },
              },
            },
            capacity: {
              page: {
                title: 'Deployment Capacity',
                subtitle:
                  'Resources allocated to servers on this node, measured against the limits configured in node settings, not the physical machine capacity. Deployment only checks memory and disk.',
                card: {
                  resources: 'Allocated Resources',
                  breakdown: 'Allocation Breakdown',
                },
                status: {
                  deploymentEnabled: 'Deployment Enabled',
                  deploymentDisabled: 'Deployment Disabled',
                  maintenanceEnabled: 'Under Maintenance',
                  deploymentPaused: 'Deployment Paused',
                  deploymentPausedAuto: 'Deployment Paused ({reason})',
                  pauseReason: {
                    memory: 'memory',
                    cpu: 'CPU',
                    unreachable: 'not answering',
                    disk: 'disk',
                  },
                  maintenanceDisabled: 'Not Under Maintenance',
                },
                label: {
                  memory: 'Memory',
                  disk: 'Disk',
                  memoryOverhead: 'Memory Overhead',
                  servers: 'Servers',
                  noLimit: 'No node limit',
                  free: '{size} free',
                  overhead: '+ {size} reserved overhead',
                  cores: '{cores} cores allocated',
                  other: 'Other ({servers})',
                  suspended: 'Suspended',
                  unlimitedServers: '{servers} with no limit',
                  overallocated: 'Overallocated by {size}',
                  noAllocations: 'No servers allocate this resource.',
                },
              },
            },
            logs: {
              title: 'Logs',
              page: {
                title: 'Node Logs',
                form: {
                  logFile: 'Log File',
                  follow: 'Follow',
                },
                button: {
                  download: 'Download Full Log',
                },
                toast: {
                  connectionLost: 'Lost connection to the node log stream.',
                },
                empty: {
                  title: 'No Log Files',
                  description: 'This node has not written any log files yet.',
                },
              },
            },
            allocations: {
              title: 'Allocations',
              page: {
                title: 'Node Allocations',
                tooltip: {
                  clearSelection: 'Clear Selection',
                  selectAllMatching: 'Select all {count} matching',
                },
                form: {
                  ipAlias: 'IP Alias',
                  portFrom: 'Port from',
                  portTo: 'Port to',
                  assigned: 'Assignment',
                  assignedOnly: 'Assigned only',
                  unassignedOnly: 'Unassigned only',
                },
                table: {
                  columns: {
                    ipAlias: 'IP Alias',
                  },
                },
                modal: {
                  create: {
                    title: 'Create Node Allocations',
                    button: {
                      create: 'Create {count}',
                    },
                    toast: {
                      created: '{allocations} created.',
                    },
                  },
                  update: {
                    title: 'Update Node Allocations',
                    button: {
                      update: 'Update {count}',
                    },
                    toast: {
                      updated: '{allocations} updated.',
                      updatedPartial:
                        '{allocations} updated. {skipped} skipped, because that port is already taken on the target IP.',
                    },
                  },
                  delete: {
                    title: 'Confirm Node Allocations Deletion',
                    content: 'Are you sure you want to delete {allocations} from **{name}**?',
                    alert: {
                      forceWarning:
                        'Force deletion removes allocations that are assigned to a server, including servers being transferred. Affected servers lose the allocation immediately and will not start correctly after their next restart.',
                    },
                    toast: {
                      deleted: '{allocations} deleted.',
                      deletedPartial:
                        '{allocations} deleted. {skipped} skipped, because they are assigned to a server.',
                    },
                  },
                },
              },
            },
            mounts: {
              title: 'Mounts',
              page: {
                title: 'Node Mounts',
                toast: {
                  added: 'Node Mount added.',
                  removed: 'Node Mount removed.',
                },
                modal: {
                  add: {
                    title: 'Add Node Mount',
                  },
                  remove: {
                    title: 'Confirm Node Mount Removal',
                    content: 'Are you sure you want to remove the mount **{mount}** from **{name}**?',
                  },
                },
              },
            },
            devices: {
              title: 'Devices',
              page: {
                title: 'Node Devices',
                toast: {
                  added: 'Node Device added.',
                  removed: 'Node Device removed.',
                },
                modal: {
                  add: {
                    title: 'Add Node Device',
                  },
                  remove: {
                    title: 'Confirm Node Device Removal',
                    content: 'Are you sure you want to remove the device **{device}** from **{name}**?',
                  },
                },
              },
            },
            databaseHosts: {
              title: 'Database Hosts',
              page: {
                title: 'Node Database Hosts',
                toast: {
                  created: 'Node database host created.',
                  deleted: 'Node database host deleted.',
                },
                modal: {
                  create: {
                    title: 'Create Node Database Host',
                  },
                  delete: {
                    title: 'Confirm Node Database Host Deletion',
                    content: 'Are you sure you want to delete the database host **{name}** from **{node}**?',
                  },
                },
              },
            },
            databaseAgentHosts: {
              title: 'Database Agent Hosts',
              page: {
                title: 'Node Database Agent Hosts',
                toast: {
                  created: 'Node database agent host created.',
                  deleted: 'Node database agent host deleted.',
                },
                modal: {
                  create: {
                    title: 'Create Node Database Agent Host',
                  },
                  delete: {
                    title: 'Confirm Node Database Agent Host Deletion',
                    content: 'Are you sure you want to delete the database agent host **{name}** from **{node}**?',
                  },
                },
              },
            },
            backups: {
              title: 'Backups',
              page: {
                title: 'Node Backups',
                input: {
                  detachedOnly: 'Only show detached backups',
                },
                tooltip: {
                  backupNotOnSameNode:
                    'This backup is not on the same node as the server. It is not viewable from the Client API.',
                },
                toast: {
                  downloadStarted: 'Download started.',
                  detached: 'Backup detached successfully.',
                  reattached: 'Reattached backup to {name} successfully.',
                  reassigned: 'Backup reassigned successfully.',
                  restoring: 'Restoring backup to {name}...',
                  exporting: 'Exporting backup to files of {name}...',
                  deletionStarted: 'Node backup deletion started.',
                },
                modal: {
                  export: {
                    title: 'Export Node Backup to Files',
                  },
                  detach: {
                    title: 'Confirm Backup Detachment',
                    content:
                      'Are you sure you want to detach this backup from its server? It will not be deleted and can be reattached later.',
                  },
                  reassign: {
                    title: 'Reassign Database Backup',
                    description:
                      'Move this backup to another {type} database instance. The instance can belong to a different server, as long as the backup is reachable from that server. Backups can only be assigned to an instance of the same database type.',
                    instancePlaceholder: 'Select a database instance',
                    serverFirst: 'Select a server first',
                    noInstances: 'No matching database instances on this server',
                  },
                  reattach: {
                    title: 'Reattach Node Backup',
                    description:
                      'Reattaching a node backup will link it to a server. This is useful if the backup is detached or you want to link it to a different server. Do note that this is not a transfer tool, unless the backup is considered remote (can be accessed by multiple nodes), the server must belong to the same node as the backup.',
                  },
                  restore: {
                    title: 'Restore Node Backup',
                    form: {
                      truncateDirectory:
                        'Do you want to empty the filesystem of this server before restoring the backup?',
                    },
                  },
                  delete: {
                    title: 'Confirm Node Backup Deletion',
                    alert: {
                      forceWarning:
                        'Force deletion removes the backup even if its configuration is missing or the remote storage cannot be reached. The backup files themselves may not be fully cleaned up, leaving orphaned data behind.',
                    },
                  },
                },
              },
            },
            servers: {
              title: 'Servers',
              page: {
                title: 'Node Servers',
                modal: {
                  transfer: {
                    title: 'Transfer Servers',
                    form: {
                      allocationMode: 'Allocation Mode',
                      transferBackups: 'Transfer backups',
                      transferBackupsDescription: 'Whether to transfer backups along with the servers.',
                    },
                    toast: {
                      started: '{servers} transfer started.',
                    },
                    confirm: {
                      title: 'Confirm Server Transfers',
                      content:
                        'Are you sure you want to transfer `{count}` servers from **{from}** to **{to}**? This action cannot be undone.',
                    },
                    enum: {
                      allocationMode: {
                        none: 'None (scrap all allocations, server will not be automatically assigned new allocations on the destination node)',
                        randomPrimary: 'Randomize primary allocation (removes additional allocations)',
                        randomAll:
                          'Randomize all allocations (recommended to avoid incompatibility issues with destination node)',
                        preservePorts:
                          'Preserve port numbers (reuses the same port numbers on the destination node where available, falls back to random allocations otherwise)',
                        eggConfigDeployment:
                          'Assign allocations based on Egg deployment configuration (only works if the Egg has a deployment configuration and the destination node has compatible allocations)',
                        eggConfigSelfAssignRange:
                          'Self-assign new allocations based on Egg port range (only works if the Egg has a port range and the destination node has compatible allocations)',
                      },
                    },
                  },
                  powerAction: {
                    title: 'Confirm Power Action',
                    content: 'Are you sure you want to **{action}** {servers}?',
                  },
                  // plugged.host
                  lighten: {
                    title: 'Lighten Load',
                    description:
                      'Moves some of the servers to the other nodes of {location}, a few at a time (Admin › Settings › Hosting › Games › Moves at Once per Node). Each server gets a new address.',
                    form: {
                      pick: 'Servers',
                      count: 'How Many',
                    },
                    enum: {
                      pick: {
                        stopped: 'Stopped servers (nobody is disconnected)',
                        busiest: 'Running servers using the most memory (stopped, moved, started again)',
                      },
                    },
                    button: 'Queue Moves',
                    toast: {
                      queued: 'Queued moves for {servers}.',
                      none: 'No server on this node fits that choice.',
                    },
                  },
                },
                // plugged.host
                button: {
                  lighten: 'Lighten Load',
                },
              },
            },
            transfers: {
              title: 'Outgoing Transfers',
              page: {
                title: 'Node Transfers',
                toast: {
                  connectionLost: 'Lost connection to the node transfers stream.',
                },
                table: {
                  columns: {
                    progress: 'Progress',
                    archiveRate: 'Archive Rate',
                    networkRate: 'Network Rate',
                  },
                },
              },
            },
            // plugged.host
            failover: {
              title: 'Failover',
              page: {
                title: 'Node Failover',
                description:
                  'When this node is down, its servers can be restored on the other nodes of its location from their newest backup on storage the other nodes reach (S3, Proxmox Backup Server, a remote restic repository). Files changed since that backup are lost, and a server gets a new address unless its ports are free on the new node. Once this node is back, the old copies on it are removed.',
                alert: {
                  off: 'Failover is **off** in Admin › Settings › Hosting › Recovery.',
                },
                empty: 'This node has not been failed over.',
                button: {
                  start: 'Fail Over',
                  drill: 'Drill',
                  cancel: 'Cancel Failover',
                  plan: 'Preview',
                  resume: 'Try Again',
                },
                mode: {
                  auto: 'Automatic Failover',
                  manual: 'Failover',
                  drill: 'Drill',
                  notify: 'Down, Reported',
                },
                status: {
                  running: 'Running',
                  done: 'Done',
                  cancelled: 'Cancelled',
                  notified: 'Reported',
                },
                serverStatus: {
                  queued: 'Queued',
                  rehoming: 'Moving',
                  restoring: 'Restoring',
                  done: 'Restored',
                  failed: 'Failed',
                  cancelled: 'Cancelled',
                  planned: 'Would Move',
                },
                table: {
                  destination: 'New Node',
                  backup: 'Backup From',
                  cleaned: 'Old Copy Removed',
                },
                cleanedPending: 'Once this node is back',
                modal: {
                  start: {
                    title: 'Fail Over This Node',
                    content:
                      'Restore every server of **{node}** on the other nodes of its location from its newest backup? Use this only when the node is down for good or for long: files changed since each backup are lost, and a server gets a new address unless its ports are free on the new node.',
                  },
                  drill: {
                    title: 'Failover Drill',
                    content:
                      'Restore one server on another node of this location from its newest backup, to check that failover works. The server is stopped here first and stays on the new node afterwards.',
                    warning: 'Files changed since its newest backup are lost.',
                  },
                  cancel: {
                    title: 'Cancel Failover',
                    content:
                      'Servers not moved yet stay on this node. Servers being moved or restored finish on their new node.',
                  },
                  plan: {
                    title: 'Failover Preview',
                    content:
                      'Where a failover would put each server of this node now, and from which backup. Nothing is moved. The failover itself checks the ports when it moves a server and may pick another node of the same location.',
                  },
                },
                toast: {
                  started: 'Failover started.',
                  cancelled: 'Failover cancelled.',
                  resumed: 'The server is tried again.',
                },
              },
            },
            tunnel: {
              title: 'Private Network',
              page: {
                title: 'Node Private Network',
                description:
                  'Servers on this node can then be connected privately to servers on any other node that is also on the network. Traffic goes node to node over an encrypted tunnel and never touches the public internet.',
                alert: {
                  unreachable: 'The node could not be reached, so its side of the network could not be checked.',
                  notSupported:
                    'This node **cannot run the private network**. It is either turned off in the node configuration, or the node uses rootless Docker, which is unsupported.',
                  noCertificate:
                    "This node has **not reported a certificate**, so no peer can open a connection to it. Restart the node's tunnel daemon to re-enrol it.",
                },
                form: {
                  host: 'Host',
                  hostDescription: 'The hostname or IP other nodes dial this one on. Resolved at connection time.',
                  port: 'Port',
                  portDescription: 'The UDP port the node listens on for other nodes. Must be reachable from them.',
                },
                section: {
                  settings: 'Network Settings',
                },
                state: {
                  title: 'Node State',
                  daemon: 'Daemon',
                  connected: 'Connected',
                  disconnected: 'Disconnected',
                  unknown: 'Unknown',
                  epoch: 'State version',
                  certificate: 'Certificate fingerprint',
                  noCertificate: 'Not reported yet',
                },
                metrics: {
                  title: 'Live Peer Links',
                  unreachable: 'The node could not be reached, so live metrics are unavailable.',
                  applied: 'State version {epoch}, {snapshots} applied',
                  stat: {
                    peers: 'Peers Connected',
                    uptime: 'Daemon Uptime',
                    controlLink: 'Control Link',
                    frontends: 'Bound Frontends',
                    flowsOpen: '{count} flows open',
                    localDrops: 'Same-Node Drops',
                    frozenFlows: '{count} flows frozen',
                  },
                  column: {
                    peer: 'Peer',
                    role: 'Role',
                    address: 'Address',
                    path: 'Path',
                    loss: 'Loss',
                    transferred: 'Transferred',
                    streams: 'Streams',
                    flows: 'Flows',
                    drops: 'Drops',
                    connected: 'Connected',
                  },
                  hint: {
                    rttMtu: 'RTT / MTU',
                    packetsEvents: 'packets / congestion',
                    inOut: 'in / out',
                    openTotal: 'open / total',
                    udpOpenTotal: 'UDP open / total',
                    datagrams: 'datagrams',
                  },
                  value: {
                    path: '{rtt} ms / {mtu}',
                    tcpOpen: '{count} TCP open',
                    linkUp: 'Up',
                    linkDown: 'Down',
                  },
                  role: {
                    initiator: 'Dialled Out',
                    acceptor: 'Accepted',
                  },
                  tooltip: {
                    roleInitiator: 'This node opened the connection, dialling the peer on its host and port.',
                    roleAcceptor: 'The peer opened the connection, dialling this node on its host and port.',
                  },
                  drop: {
                    sendBufferFull: 'Send buffer full',
                    unknownFlow: 'Unknown flow',
                    fragTimeout: 'Fragment timeout',
                    fragLimit: 'Fragment limit',
                    oversize: 'Oversized',
                    malformed: 'Malformed',
                  },
                },
                button: {
                  enable: 'Enable',
                  disable: 'Disable',
                  rotate: 'Rotate Identity',
                },
                toast: {
                  connectionLost: 'Lost connection to the node tunnel metrics stream.',
                  enabled: 'Node added to the private network.',
                  updated: 'Private network settings saved.',
                  disabled: 'Node removed from the private network.',
                  rotated: 'Node identity rotated.',
                },
                modal: {
                  disable: {
                    title: 'Confirm Removal From the Private Network',
                    content:
                      'Every connection to and from the servers on this node is dropped, and those servers lose their private addresses.',
                  },
                  rotate: {
                    title: 'Confirm Identity Rotation',
                    content:
                      'Peers sever their connections to this node immediately. It re-admits itself with a fresh certificate within a minute, and connections re-establish on their own.',
                  },
                },
              },
            },
          },
          modal: {
            delete: {
              title: 'Confirm Node Deletion',
            },
            // plugged.host: force-delete every server on an offline node, then the node
            forceNuke: {
              button: 'Force Nuke',
              title: 'Force Nuke Node',
              body: 'This **force deletes every server on {name}** and then deletes the node from the panel. It only works while the node is offline or not responding: the panel refuses a node that answers. This cannot be undone.',
              confirm: 'Force nuke',
              done: '{count} servers deleted and {name} removed.',
            },
            bulkConfig: {
              title: 'Update Configuration - {nodes}',
              button: {
                apply: 'Apply to {nodes}',
              },
              toast: {
                applied: 'Configuration applied to {nodes}.',
              },
              error: {
                invalidYaml: 'Invalid YAML: {error}',
              },
            },
            upgrade: {
              title: 'Upgrade Wings - {name}',
              content:
                'Wings downloads the release from `{repository}` ({provider}), replaces its binary and restarts. The node is unreachable for a few seconds while it restarts.',
              form: {
                version: 'Version',
                versionDescription: 'A release version such as 1.2.8, or latest for the newest stable release.',
              },
              toast: {
                scheduled: 'Upgrade of {name} to {version} scheduled, the node is restarting.',
                ignored:
                  '{name} ignored the upgrade, its local configuration disables upgrades started from the panel.',
              },
            },
          },
        },
        servers: {
          title: 'Servers',
          resourceName: 'Server',
          quickAction: {
            viewClient: 'View Server in Client Area',
            transfer: 'Transfer Server',
            suspend: 'Request Suspension',
            unsuspend: 'Unsuspend Server',
            clearState: 'Clear Server State',
            delete: 'Delete Server',
          },
          bulkActions: {
            verb: {
              suspend: 'suspend',
              unsuspend: 'unsuspend',
              clearState: 'clear the state of',
              delete: 'delete',
            },
            modal: {
              title: 'Confirm Bulk Action',
              content: 'Are you sure you want to {action} **{servers}**?',
              deleteContent:
                'Are you sure you want to permanently delete **{servers}** and everything on them? This cannot be undone.',
              form: {
                deleteBackups: 'Do you want to delete backups of these servers?',
              },
              alert: {
                forceWarning:
                  'Force deletion removes these servers from the panel even if their nodes cannot be reached. Their files and databases may not be fully cleaned up, leaving orphaned data behind.',
              },
            },
            successWithSkipped: 'Successfully {action} {servers}. {skippedServers} skipped.',
            nothingToDo: 'Every selected server is already in that state.',
          },
          externalIdLookup: {
            button: 'Find by External ID',
            modal: {
              title: 'Look Up by External ID',
              form: {
                externalIdPlaceholder: 'e.g. my-server-001',
                search: 'Search',
              },
              result: {
                title: 'Server Found',
                name: 'Name',
                owner: 'Owner',
                node: 'Node',
                viewServer: 'View Server',
              },
              notFound: 'No server found with that external ID.',
            },
          },
          tabs: {
            overview: {
              title: 'Overview',
              page: {
                title: 'Server Overview',
                card: {
                  owner: 'Owner',
                  nodeAndLocation: 'Node & Location',
                  serverDetails: 'Server Details',
                  resourceLimits: 'Resource Limits',
                  featureLimits: 'Feature Limits',
                },
                label: {
                  user: 'User',
                  createdAt: 'Created',
                  node: 'Node',
                  memoryLimit: 'Memory Limit',
                  diskLimit: 'Disk Limit',
                  sftpAddress: 'SFTP Address',
                  none: 'None',
                  egg: 'Egg',
                  autoKill: 'Auto-Kill',
                  memory: 'Memory',
                  disk: 'Disk',
                  swap: 'Swap',
                  allocations: 'Allocations',
                  databases: 'Databases',
                  databaseAgents: 'Agent Databases',
                  backups: 'Backups',
                  schedules: 'Schedules',
                  unlimited: 'Unlimited',
                  autoKillSeconds: '{seconds}s',
                  autoKillDisabled: 'Disabled',
                  trash: 'Trash',
                  labels: 'Labels',
                  uuid: 'UUID',
                },
                badge: {
                  suspended: 'Suspended',
                  transferring: 'Transferring',
                  admin: 'Admin',
                },
                suspension: {
                  title: 'Suspension',
                  kind: {
                    manual: 'An admin',
                    abuse: 'Abuse checks',
                    noprofit: 'Zaleris (account deleted)',
                    unpaid: 'Unpaid (paid server)', // plugged.host
                    alt: 'Zaleris anti-alt review', // plugged.host
                  },
                  label: {
                    kind: 'Suspended By',
                    suspendedBy: 'Admin',
                    viewUser: 'View user',
                    since: 'Since',
                    reason: 'Reason',
                    deleteAt: 'Deleted On',
                    notDeleted: 'Not scheduled',
                  },
                },
              },
            },
            general: {
              page: {
                titleCreate: 'Create Server',
                titleUpdate: 'Update Server',
                card: {
                  basicInformation: 'Basic Information',
                  serverAssignment: 'Server Assignment',
                  resourceLimits: 'Resource Limits',
                  serverConfiguration: 'Server Configuration',
                  featureLimits: 'Feature Limits',
                  allocations: 'Allocations',
                  variables: 'Variables',
                },
                alert: {
                  suspended: 'This server is suspended.',
                  selectEggForVariables: 'Please select an egg before you can configure variables.',
                },
                badge: {
                  serverSuspended: 'Server Suspended',
                },
                empty: {
                  noEggs: {
                    title: 'No eggs installed yet',
                    description:
                      'Servers are created from eggs. Install one from an egg repository and it will be selected for this server right away.',
                    button: 'Install from Repository',
                  },
                },
                form: {
                  serverNamePlaceholder: 'My Game Server',
                  externalIdPlaceholder: 'Optional external identifier',
                  descriptionPlaceholder: 'Server description',
                  owner: 'Owner',
                  ownerCreateHint: "Can't find them? Create a new user",
                  eggInstallHint: "Can't find it? Install one from a repository",
                  egg: 'Egg',
                  backupConfigurationPlaceholder: 'Inherit from Node/Location',
                  cpuLimit: 'CPU Limit (%)',
                  cpuLimitDescription: 'The CPU limit in % that the server can use.',
                  cpuLimitTooltip: '1 thread = 100%. 0 will not set a limit.',
                  swap: 'Swap',
                  swapDescription: 'The amount of swap to give this server.',
                  swapTooltip: '-1 will not set a limit.',
                  memoryDescription: 'The Memory limit of the server container.',
                  memoryTooltip: '0 will not set a limit.',
                  memoryOverhead: 'Memory Overhead',
                  memoryOverheadDescription: 'Hidden Memory that will be added to the container.',
                  diskSpace: 'Disk Space',
                  diskSpaceDescription: 'The disk limit of the server.',
                  diskSpaceTooltip:
                    '0 will not set a limit. This is a soft-limit unless the disk limiter is configured on Wings.',
                  ioWeight: 'IO Weight',
                  ioWeightDescription: 'The relative IO Weight of the server container compared to other containers.',
                  ioWeightTooltip: '0-1000. May not work on all systems.',
                  bandwidth: {
                    upload: 'Upload Limit',
                    download: 'Download Limit',
                    description: '0 will not set a limit.',
                    unavailable: 'The node does not support bandwidth limits.',
                    disabled: 'Bandwidth limits are disabled in the node configuration.',
                  },
                  pinnedCpus: 'Pinned CPUs',
                  pinnedCpusDescription: 'The CPU cores this server is pinned to.',
                  pinnedCpusTooltip: 'By index, e.g. 0, 1, 2. Leave empty to allow all cores.',
                  // plugged.host: docs/features/dedicated.md
                  dedicatedPlan: 'Paid Plan',
                  dedicatedPlanDescription:
                    "A paid plan: its size, on a dedicated node of the plan, pinned to threads the panel picks there. The server is not counted in its owner's allowance.",
                  predefinedDockerImages: 'Predefined Docker Images',
                  predefinedDockerImagesPlaceholder: 'No predefined image selected',
                  startupCommandCustom: 'Custom',
                  predefinedStartupCommands: 'Predefined Startup Commands',
                  labels: 'Container Labels',
                  labelsDescription:
                    'Docker labels put on the server container, readable in the startup command as server.labels.<key>. Applied on the next start.',
                  startOnCompletion: 'Start on Completion',
                  startOnCompletionDescription: 'Start server after installation completes.',
                  skipInstaller: 'Skip Installer',
                  skipInstallerDescription: 'Skip running the install script.',
                  hugepagesPassthroughEnabled: 'Enable Hugepages Passthrough',
                  hugepagesPassthroughEnabledDescription:
                    'Enable hugepages passthrough for the server (mounts /dev/hugepages into the container).',
                  kvmPassthroughEnabled: 'Enable KVM Passthrough',
                  kvmPassthroughEnabledDescription:
                    'Enable KVM passthrough for the server (allows access to /dev/kvm inside the container).',
                  allocationsLimit: 'Allocations',
                  databasesLimit: 'Databases',
                  databaseAgentsLimit: 'Agent Databases',
                  backupsLimit: 'Backups',
                  schedulesLimit: 'Schedules',
                },
                modal: {
                  confirmNoAllocation: {
                    title: 'No Primary Allocation Assigned',
                    content:
                      'You are creating a server without assigning any primary allocation. Are you sure you want to continue?',
                    button: {
                      confirm: 'Create Anyway',
                    },
                  },
                },
              },
            },
            allocations: {
              title: 'Allocations',
              page: {
                title: 'Server Allocations',
                table: {
                  columns: {
                    ipAlias: 'IP Alias',
                  },
                },
                form: {
                  notesPlaceholder: 'Notes',
                },
                // plugged.host: docs/features/allocations.md
                button: {
                  lock: 'Lock',
                  unlock: 'Unlock',
                },
                // plugged.host
                tooltip: {
                  locked: "Locked: the server's users cannot remove it.",
                },
                toast: {
                  updated: 'Allocation updated.',
                  setPrimary: 'Allocation set as primary.',
                  unsetPrimary: 'Allocation unset as primary.',
                  removed: 'Allocation removed.',
                  added: '{count} allocations added.',
                  locked: 'Allocation locked.', // plugged.host
                  unlocked: 'Allocation unlocked.', // plugged.host
                },
                modal: {
                  add: {
                    title: 'Add Server Allocations',
                    form: {
                      allocations: 'Allocations',
                    },
                    button: {
                      add: 'Add {count}',
                    },
                  },
                  remove: {
                    title: 'Confirm Allocation Removal',
                    content: 'Are you sure you want to remove **{allocation}**?',
                  },
                },
              },
            },
            variables: {
              title: 'Variables',
              page: {
                title: 'Server Variables',
                toast: {
                  updated: 'Server variables updated.',
                },
              },
            },
            mounts: {
              title: 'Mounts',
              page: {
                title: 'Server Mounts',
                toast: {
                  added: 'Server Mount added.',
                  deleted: 'Server Mount deleted.',
                },
                modal: {
                  add: {
                    title: 'Add Server Mount',
                  },
                  remove: {
                    title: 'Confirm Server Mount Removal',
                    content: 'Are you sure you want to remove the mount **{mount}** from **{name}**?',
                  },
                },
              },
            },
            devices: {
              title: 'Devices',
              page: {
                title: 'Server Devices',
                toast: {
                  added: 'Server Device added.',
                  deleted: 'Server Device deleted.',
                },
                modal: {
                  add: {
                    title: 'Add Server Device',
                  },
                  remove: {
                    title: 'Confirm Server Device Removal',
                    content: 'Are you sure you want to remove the device **{device}** from **{name}**?',
                  },
                },
              },
            },
            backups: {
              title: 'Backups',
              page: {
                title: 'Server Backups',
                input: {
                  partiallyDetachedOnly: 'Only show partially detached backups',
                },
              },
            },
            databases: {
              title: 'Databases',
              page: {
                databases: {
                  title: 'Classic Databases',
                },
                instances: {
                  title: 'Managed Databases',
                },
              },
            },
            subdomains: {
              title: 'Subdomains',
              subdomain: 'Subdomain',
              free: 'Free',
              created: 'Added',
              empty: 'This server has no subdomains.',
              limit: 'Subdomain Limit',
              limitDescription: 'Empty follows the subdomain settings ({default}).',
              toast: {
                limitSaved: 'Subdomain limit saved.',
                deleted: '{name} deleted.',
                deletedRefund: '{name} deleted, {count} tokens refunded.',
                customDeleted: '{domain} deleted.', // plugged.host
              },
            },
            logs: {
              title: 'Logs',
              page: {
                title: 'Server Logs',
                form: {
                  logType: 'Log Type',
                },
                enum: {
                  logType: {
                    console: 'Console',
                    install: 'Install',
                  },
                },
              },
            },
            management: {
              title: 'Management',
              page: {
                title: 'Server Management',
                trash: {
                  title: 'Trash',
                  toast: {
                    updated: 'Server trash settings updated.',
                  },
                },
                transfer: {
                  title: 'Transfer',
                  content: "Transfer this server and it's data to another node within this system.",
                  toast: {
                    started: 'Server transfer started.',
                  },
                  modal: {
                    title: 'Server Transfer',
                    form: {
                      backupsToTransfer: 'Backups to transfer',
                      // plugged.host: a location's best node (docs/features/transfers.md)
                      target: 'Destination',
                      targetDescription:
                        'The best node is the one of that location with room and the least load, as for a player’s move. When the move fails, another node there is tried.',
                      targetOwnLocation: 'Best other node of {location}',
                      targetLocation: 'Best node of {location}',
                      targetNode: 'A node chosen by hand',
                      start: 'Start the Server When It Arrives',
                      startDescription: 'Off: it is started again only if it was running before the move.',
                      locationInfo:
                        'Its ports are kept where they are free on the new node and made otherwise. Its backups move along, and the old copy is removed only once the new node has confirmed everything.',
                    },
                    tooltip: {
                      aioNotSupported: 'Transfers to the All-In-One node are not supported.',
                    },
                    confirm: {
                      title: 'Confirm Server Transfer',
                      content: 'Are you sure you want to transfer **{name}** from **{from}** to **{to}**?',
                      // plugged.host
                      contentLocation: 'Move **{name}** from **{from}** to the best node of **{location}**?',
                      alert: {
                        notAllBackupsSelected:
                          'You have not selected all backups to transfer, the remaining backups will become partially detached if the transfer completes successfully.',
                      },
                    },
                  },
                },
                suspend: {
                  title: 'Request suspension',
                  content:
                    'Neo checks the report against a file scan. The server stays active unless Neo confirms a violation.',
                  button: 'Request review',
                  toast: {
                    suspended: 'Server suspended.',
                  },
                  modal: {
                    title: 'Request Neo review',
                    content:
                      'Neo will review file scan results for **{name}**. Approval immediately stops the server and gives staff full access. Do not include secrets in your report.',
                    form: {
                      reason: 'Reason',
                      reasonDescription: "Shown to the server's owner and subusers.",
                      deleteAfter: 'Delete the Server',
                      deleteAfterDescription:
                        'Deletes the server with its files after this time, unless it is unsuspended first. Its backups stay.',
                      deleteOptions: {
                        never: 'Never',
                        oneDay: 'After 1 day',
                        threeDays: 'After 3 days',
                        sevenDays: 'After 7 days',
                        thirtyDays: 'After 30 days',
                      },
                    },
                  },
                },
                unsuspend: {
                  title: 'Unsuspend',
                  content:
                    'This will unsuspend the server, allowing it to start again. The user will be able to access their files and otherwise manage the server through the panel or API.',
                  button: 'Unsuspend',
                  toast: {
                    unsuspended: 'Server unsuspended.',
                  },
                  modal: {
                    title: 'Confirm Server Unsuspension',
                    content:
                      'Are you sure you want to unsuspend **{name}**? This will allow the server to start again. The user will be able to access their files and otherwise manage the server through the panel or API.',
                  },
                },
                clearState: {
                  title: 'Clear State',
                  content: 'This will clear the server state known by the panel.',
                  button: 'Clear State',
                  toast: {
                    cleared: 'Server state cleared.',
                  },
                  modal: {
                    title: 'Confirm Server State Clear',
                    content:
                      'Are you sure you want to clear the state of **{name}**? This will clear any known pending transfers and status failures, please make sure it is safe to do this before clicking without reason.',
                  },
                },
                delete: {
                  title: 'Delete',
                  content: 'This will delete the server and all of its data. This action cannot be undone.',
                  toast: {
                    deleted: 'Server deleted.',
                  },
                  modal: {
                    title: 'Confirm Server Deletion',
                    description: 'You are about to delete **{name}**. Are you sure?',
                    form: {
                      deleteBackups: 'Do you want to delete backups of this server?',
                      confirmServerName: 'Confirm Server Name',
                    },
                    alert: {
                      forceWarning:
                        'Force deletion skips the normal shutdown sequence. The server files on the node may not be fully cleaned up, leaving orphaned data behind.',
                    },
                  },
                },
              },
            },
            viewClient: {
              title: 'View in Client Area',
            },
          },
        },
        nests: {
          title: 'Nests',
          resourceName: 'Nest',
          tabs: {
            general: {
              page: {
                titleCreate: 'Create Nest',
                titleUpdate: 'Update Nest',
                modal: {
                  delete: {
                    title: 'Confirm Nest Deletion',
                    form: {
                      deleteEggs: 'Do you want to delete all eggs in this nest?',
                    },
                  },
                },
              },
            },
            eggs: {
              title: 'Eggs',
              page: {
                title: 'Eggs',
                resourceName: 'Egg',
                dropzone: {
                  title: 'Drop some files here to import as Eggs',
                  subtitle: 'Release to start importing',
                },
                button: {
                  updateFromRepository: 'Update from Repository',
                  fromFile: 'from File',
                  fromUrl: 'from URL',
                  fromRepository: 'from Repository',
                },
                toast: {
                  imported: 'Egg imported.',
                  importedBulk: '{eggs} imported.',
                  importFailed: 'Failed to import {url}: {error}',
                  moved: 'Egg moved.',
                  movedBulk: '{eggs} moved.',
                  deletedBulk: '{eggs} deleted.',
                  updatedFromRepository: '{eggs} updated using their respective repository egg successfully.',
                  parseFailed: 'Failed to parse egg: {error}',
                },
                modal: {
                  importUrl: {
                    title: 'Import Eggs from URL',
                    urls: 'URLs',
                    urlsDescription: 'Direct links to exported eggs in JSON or YAML format.',
                  },
                  updateUrl: {
                    title: 'Update Egg from URL',
                    url: 'URL',
                    urlDescription: 'Direct link to an exported egg in JSON or YAML format.',
                  },
                  move: {
                    title: 'Move Egg',
                  },
                  moveBulk: {
                    title: 'Move Eggs',
                    confirm: 'Move {eggs}',
                  },
                  deleteBulk: {
                    title: 'Confirm Egg Deletion',
                    content: 'Are you sure you want to delete `{count}` eggs?',
                  },
                },
                tabs: {
                  general: {
                    page: {
                      titleCreate: 'Create Egg',
                      titleUpdate: 'Update Egg',
                      card: {
                        startupConfiguration: 'Startup Configuration',
                        stopConfiguration: 'Stop Configuration',
                        configFiles: 'Config Files Configuration',
                      },
                      form: {
                        eggRepository: 'Egg Repository',
                        eggRepositoryEgg: 'Egg Repository Egg',
                        startupDone: 'Startup Done',
                        startupDoneDescription: 'Console message indicating startup completion.',
                        stripAnsi: 'Strip ANSI from startup messages',
                        stripAnsiDescription:
                          'Removes ANSI control characters from the console output before matching startup completion.',
                        stopType: 'Stop Type',
                        stopCommand: 'Stop Command',
                        stopSignal: 'Stop Signal',
                        parser: 'Parser',
                        createNewFile: 'Create New File',
                        createNewFileDescription:
                          'If enabled, the file will be created if it does not exist. If disabled, the file must already exist or the replacement will fail.',
                        match: 'Match',
                        ifValue: 'If Value',
                        insertNew: 'Insert New',
                        insertNewDescription:
                          'If enabled, if no existing value matches the "Match" field, the "Replace With" value will be inserted into the file. If disabled, if no match is found, no changes will be made to the file.',
                        updateExisting: 'Update Existing',
                        updateExistingDescription:
                          'If enabled, if a match is found, it will be replaced with the "Replace With" value. If disabled, the replacement will only insert new values and will fail if a match is found.',
                        startupCommands: 'Startup Commands',
                        forceOutgoingIp: 'Force Outgoing IP',
                        separatePort: 'Separate IP and Port',
                        separatePortDescription:
                          'Separates the primary IP and port on the Console page instead of joining them with ":".',
                        features: 'Features',
                        featurePlaceholder: 'Feature',
                        fileDenylist: 'File Deny List',
                        dockerImages: 'Docker Images',
                      },
                      enum: {
                        stopType: {
                          command: 'Send Command',
                          signal: 'Send Signal',
                          docker: 'Docker Stop',
                        },
                      },
                      emptyConfigFiles: 'No config files defined.',
                      emptyReplacements: 'No replacements defined.',
                      button: {
                        addReplacement: 'Add Replacement',
                        addConfigFile: 'Add Config File',
                      },
                      toast: {
                        exported: 'Egg exported.',
                        updated: 'Egg updated.',
                      },
                      modal: {
                        delete: {
                          title: 'Confirm Egg Deletion',
                        },
                      },
                    },
                  },
                  installationScript: {
                    title: 'Installation Script',
                    page: {
                      title: 'Egg Installation Script',
                      form: {
                        container: 'Installation Container',
                        entrypoint: 'Container Entrypoint',
                      },
                      toast: {
                        updated: 'Egg script updated.',
                      },
                    },
                  },
                  variables: {
                    title: 'Variables',
                    page: {
                      empty: {
                        title: 'No Variables',
                        description:
                          'Servers using this egg have nothing to set on their Startup page. Add a variable to pass a setting into the startup command and install script.',
                        descriptionReadOnly: 'Servers using this egg have nothing to set on their Startup page.',
                      },
                      title: 'Egg Variables',
                      aria: {
                        reorder: 'Reorder variable',
                      },
                      form: {
                        supportsMarkdown: 'Supports Markdown formatting.',
                        defaultValue: 'Default Value',
                        userViewable: 'User Viewable',
                        userEditable: 'User Editable',
                        secret: 'Secret',
                        rules: 'Rules',
                        rulesDescription:
                          'See https://laravel.com/docs/12.x/validation#available-validation-rules for the available validation rules.',
                      },
                      toast: {
                        created: 'Egg variable created.',
                        updated: 'Egg variable updated.',
                        deleted: 'Egg variable deleted.',
                        duplicated: 'Egg variable duplicated.',
                      },
                      modal: {
                        delete: {
                          title: 'Confirm Egg Variable Removal',
                          content: 'Are you sure you want to remove **{variable}**?',
                          emptyVariable: 'this empty variable',
                        },
                        duplicate: {
                          title: 'Duplicate Egg Variable',
                        },
                      },
                    },
                  },
                  mounts: {
                    title: 'Mounts',
                    page: {
                      title: 'Egg Mounts',
                      toast: {
                        added: 'Egg Mount added.',
                        deleted: 'Egg Mount deleted.',
                      },
                      modal: {
                        add: {
                          title: 'Add Egg Mount',
                        },
                        delete: {
                          title: 'Confirm Egg Mount Removal',
                          content: 'Are you sure you want to remove the mount **{mount}** from **{egg}**?',
                        },
                      },
                    },
                  },
                  devices: {
                    title: 'Devices',
                    page: {
                      title: 'Egg Devices',
                      toast: {
                        added: 'Egg Device added.',
                        deleted: 'Egg Device deleted.',
                      },
                      modal: {
                        add: {
                          title: 'Add Egg Device',
                        },
                        delete: {
                          title: 'Confirm Egg Device Removal',
                          content: 'Are you sure you want to remove the device **{device}** from **{egg}**?',
                        },
                      },
                    },
                  },
                  servers: {
                    title: 'Servers',
                    page: {
                      title: 'Egg Servers',
                    },
                  },
                },
              },
            },
          },
        },
        eggConfigurations: {
          title: 'Egg Configurations',
          resourceName: 'Egg Configuration',
          table: {
            columns: {
              order: 'Order',
              appliesTo: 'Applies To',
            },
          },
          tabs: {
            general: {
              page: {
                titleCreate: 'Create Egg Configuration',
                titleUpdate: 'Update Egg Configuration',
                form: {
                  order: 'Order',
                  eggsPlaceholder: 'Select Eggs',
                  eggsEmpty:
                    'No eggs are configured. Matching by egg or nest has nothing to select until a nest and egg exist.',
                  nestsPlaceholder: 'Select Nests',
                  nodesPlaceholder: 'Select Nodes',
                  locationsPlaceholder: 'Select Locations',
                  matcher: 'Applies To',
                  matcherDescription:
                    'Decides which servers this configuration applies to, by their egg, nest, node or location. When several configurations apply to a server, those with a higher order override those with a lower one.',
                  matcherType: 'Matcher Type',
                },
                matcher: {
                  allMustMatch: 'All matchers must match:',
                  anyMustMatch: 'Any matcher must match:',
                  mustNotMatch: 'Matcher must not match:',
                },
                button: {
                  addMatcher: 'Add Matcher',
                },
                enum: {
                  matcherType: {
                    never: 'Never (Applies to nothing)',
                    all: 'All (Always applies)',
                    and: 'AND (All must match)',
                    or: 'OR (Any must match)',
                    not: 'NOT (Must not match)',
                    eggs: 'Eggs',
                    nests: 'Nests',
                    nodes: 'Nodes',
                    locations: 'Locations',
                  },
                  featureState: {
                    inherit: 'Inherit',
                    enabled: 'Enabled',
                    disabled: 'Disabled',
                  },
                  deploymentType: {
                    random: 'Random',
                    range: 'Port Range',
                    addPrimary: 'Add to Primary',
                    subtractPrimary: 'Subtract from Primary',
                    multiplyPrimary: 'Multiply Primary',
                    dividePrimary: 'Divide Primary',
                  },
                },
                allocation: {
                  title: 'Allocation Configuration',
                  form: {
                    userSelfAssign: 'User Self Assign',
                    userSelfAssignDescription:
                      'Allow users to create their own allocations from a specified port range.',
                    requirePrimaryAllocation: 'Require Primary Allocation',
                    requirePrimaryAllocationDescription: 'Whether users must always have a primary allocation.',
                    automaticAllocationStart: 'Automatic Allocation Start',
                    automaticAllocationEnd: 'Automatic Allocation End',
                    dedicatedIp: 'Dedicated IP',
                    dedicatedIpDescription: 'Assign a dedicated ip address for servers using this egg configuration.',
                    primaryAllocation: 'Primary Allocation',
                    primaryAllocationDescription: 'Configure a primary port assignment for deployment.',
                    primaryStartPort: 'Primary Start Port',
                    primaryEndPort: 'Primary End Port',
                    assignToVariable: 'Assign to Variable',
                    assignToVariablePlaceholder: 'e.g. SERVER_PORT',
                    assignToVariableDescription: 'Optional environment variable to receive the assigned primary port.',
                  },
                  divider: {
                    deployment: 'Deployment',
                  },
                  additionalPorts: {
                    title: 'Additional Ports',
                    button: 'Add Rule',
                    empty: 'No additional port rules configured.',
                  },
                  deployment: {
                    form: {
                      startPort: 'Start Port',
                      endPort: 'End Port',
                      assignToVariable: 'Assign to Variable',
                      assignToVariableDescription:
                        'Optional environment variable to receive the assigned port from this rule.',
                      assignToVariablePlaceholder: 'e.g. SERVER_PORT',
                    },
                    removeRule: 'Remove deployment rule',
                  },
                },
                features: {
                  title: 'Feature Configuration',
                  description:
                    'Unlike other sections, each feature set to Inherit keeps the value from lower-order configurations. Features nobody sets stay enabled.',
                  form: {
                    firewall: 'Firewall',
                    firewallDescription:
                      'Lets users manage firewall rules for their servers. Disabling keeps existing rules but stops enforcing them.',
                    privateNetwork: 'Private Network',
                    privateNetworkDescription:
                      'Lets servers join the private network and connect to other servers. Disabling removes them from the network until it is enabled again.',
                  },
                },
                startup: {
                  title: 'Startup Configuration',
                  form: {
                    allowCustomStartupCommand: 'Allow Custom Startup Command',
                    allowCustomStartupCommandDescription:
                      'Allow users to set their own, non-predefined startup commands.',
                  },
                },
                modal: {
                  delete: {
                    title: 'Confirm Egg Configuration Deletion',
                  },
                },
              },
            },
          },
        },
        eggLibrary: {
          title: 'Egg Library',
          tabs: {
            installed: {
              title: 'Installed',
              page: {
                title: 'Installed Eggs',
                empty: {
                  title: 'No eggs installed yet',
                  description:
                    'Eggs installed from repositories or imported by hand show up here. Browse the available eggs to install your first one.',
                  button: 'Browse Available Eggs',
                },
                toast: {
                  updated: '{egg} updated from its repository.',
                },
              },
            },
            available: {
              title: 'Available',
              page: {
                title: 'Available Eggs',
                empty: {
                  title: 'No eggs available',
                  description:
                    'Add an egg repository and it is synced automatically, the eggs you can install show up here.',
                  button: 'Go to Egg Repositories',
                },
              },
            },
          },
          card: {
            repository: 'Repository',
            author: 'Author',
            installedIn: 'Installed in',
          },
          badge: {
            manual: 'Manual',
          },
          button: {
            open: 'Open',
            readme: 'README',
          },
        },
        eggRepositories: {
          title: 'Egg Repositories',
          resourceName: 'Egg Repository',
          table: {
            columns: {
              gitRepository: 'Git Repository',
            },
          },
          tabs: {
            general: {
              page: {
                titleCreate: 'Create Egg Repository',
                titleUpdate: 'Update Egg Repository',
                form: {
                  gitRepository: 'Git Repository',
                  credentials: 'Repository Credentials',
                  credentialType: 'Credential Type',
                  password: 'Password or Access Token',
                  privateKey: 'Private Key',
                  passphrase: 'Passphrase',
                  defaultNest: 'Default Nest',
                  defaultNestDescription:
                    'Eggs installed from this repository go into this nest unless another one is chosen.',
                  autoSync: 'Automatic Sync',
                  autoSyncDescription:
                    'Re-sync this repository once a day so new and updated eggs show up without pressing Sync.',
                },
                enum: {
                  credentialType: {
                    none: 'None',
                    password: 'Password',
                    privateKey: 'Private Key',
                  },
                },
                button: {
                  sync: 'Sync',
                },
                toast: {
                  synced: 'Egg repository synchronised, found {eggs}.',
                },
                alert: {
                  credentialsCleared:
                    'Changing the scheme, host or port of the repository clears its stored credentials. Enter them again below if the new host needs them.',
                },
                modal: {
                  delete: {
                    title: 'Confirm Egg Repository Deletion',
                  },
                },
              },
            },
            eggs: {
              title: 'Eggs',
              page: {
                title: 'Egg Repository Eggs',
                table: {
                  columns: {
                    path: 'Path',
                    repository: 'Repository',
                    installedIn: 'Installed In',
                  },
                },
                toast: {
                  installed: '{eggs} installed.',
                  alreadyInstalled: 'This egg was already installed in {nest}, the existing egg was used.',
                },
                modal: {
                  install: {
                    title: 'Install {eggs}',
                    button: 'Install {eggs}',
                  },
                  catalog: {
                    title: 'Install Egg from Repository',
                    searchPlaceholder: 'Search eggs in every repository...',
                    selected: 'Selected: **{egg}**',
                    moreResults: 'Showing {shown} of {total} eggs, keep typing to narrow it down.',
                    installingInto: 'The egg will be installed into **{nest}**.',
                    noEggs:
                      'No eggs are available yet. Add an egg repository under Egg Repositories, it is synced automatically.',
                    button: 'Install',
                    buttonSelect: 'Install & Select',
                  },
                },
                drawer: {
                  noReadme: 'This egg does not have a README.',
                },
              },
            },
          },
        },
        databaseHosts: {
          title: 'Database Hosts',
          resourceName: 'Database Host',
          tabs: {
            general: {
              page: {
                titleCreate: 'Create Database Host',
                titleUpdate: 'Update Database Host',
                form: {
                  publicHost: 'Public Host',
                  publicPort: 'Public Port',
                  connectionCredentials: 'Connection Credentials',
                  credentialType: 'Credential Type',
                  connectionString: 'Connection String',
                },
                enum: {
                  credentialType: {
                    connectionString: 'Connection String',
                    details: 'Details',
                  },
                },
                button: {
                  testConnection: 'Test Connection',
                },
                tooltip: {
                  errorWhileFetchingVersion: 'Error while fetching version',
                },
                toast: {
                  tested: 'Test successfully completed.',
                },
                modal: {
                  delete: {
                    title: 'Confirm Database Host Deletion',
                    alert: {
                      forceWarning:
                        'Force deletion removes all databases on this host. The databases on the host itself may not be fully cleaned up, leaving orphaned data behind.',
                    },
                  },
                },
              },
            },
            overview: {
              title: 'Overview',
              page: {
                title: 'Database Host Overview',
                status: {
                  deploymentEnabled: 'Deployment Enabled',
                  deploymentDisabled: 'Deployment Disabled',
                  maintenanceEnabled: 'Maintenance Enabled',
                  maintenanceDisabled: 'Maintenance Disabled',
                },
                card: {
                  hostDetails: 'Host Details',
                  systemInfo: 'System Information',
                  sizes: 'Databases by Size',
                },
                label: {
                  address: 'Address',
                  publicAddress: 'Public Address',
                  createdAt: 'Created',
                  version: 'Version',
                  unavailable: 'Unavailable',
                  databases: 'Databases',
                  totalSize: 'Total Size',
                  share: 'Share',
                  other: 'Other ({databases})',
                  noDatabases: 'No databases on this host store any data yet.',
                },
                alert: {
                  maintenance: 'Database sizes are unavailable while the host is in maintenance mode.',
                },
              },
            },
            databases: {
              title: 'Databases',
              page: {
                title: 'Database Host Databases',
                modal: {
                  delete: {
                    title: 'Confirm Database Deletion',
                    toast: {
                      deleted: 'Database has been deleted.',
                    },
                    alert: {
                      forceWarning:
                        'Force deletion ignores the database lock and the host maintenance state. The database on the host itself may not be fully cleaned up, leaving orphaned data behind.',
                    },
                  },
                },
              },
            },
          },
        },
        databaseAgentHosts: {
          title: 'Database Agent Hosts',
          resourceName: 'Database Agent Host',
          tabs: {
            general: {
              page: {
                titleCreate: 'Create Database Agent Host',
                titleUpdate: 'Update Database Agent Host',
                tooltip: {
                  errorWhileFetchingVersion: 'Error while fetching version',
                  updateAvailable: '{version} (Update Available)',
                  latestVersionUnknown: '{version} (Latest Version Unknown)',
                },
                form: {
                  typePublicHost: 'Public Host',
                  typePublicPort: 'Public Port',
                  memoryDescription: 'The total memory available for database instances on this host.',
                  diskDescription: 'The total disk available for database instances on this host.',
                  unlimitedTooltip: '0 will not set a limit.',
                },
                alert: {
                  urlMissingPort:
                    'No port specified. The panel will connect to this host on port {port}. The database agent listens on port {agentPort} by default, so add it to the URL unless a reverse proxy on port {port} forwards to the agent.',
                },
                button: {
                  resetToken: 'Reset Token',
                  testConnection: 'Test Connection',
                  updateConfig: 'Update Config',
                },
                toast: {
                  tested: 'Test successfully completed.',
                  tokenReset: 'Database agent host token reset.',
                },
                modal: {
                  delete: {
                    title: 'Confirm Database Agent Host Deletion',
                    alert: {
                      forceWarning:
                        'Force deletion removes all instances on this host. Instances the agent cannot be reached for may not be fully cleaned up, leaving orphaned data behind.',
                    },
                  },
                },
              },
            },
            instances: {
              title: 'Instances',
              page: {
                title: 'Instances',
                modal: {
                  editInstance: {
                    title: 'Edit {name}',
                    toast: {
                      updated: 'Instance has been updated.',
                    },
                    form: {
                      imageDescription:
                        'Pins the instance to a specific docker image. Leave empty to follow the template image, including future template updates.',
                      env: 'Environment Overrides',
                      override: 'Override {field}',
                    },
                  },
                  deleteInstance: {
                    title: 'Confirm Managed Database Deletion',
                    toast: {
                      deleted: 'Managed database deleted.',
                    },
                    alert: {
                      forceWarning:
                        'Force deletion removes the instance even if the agent cannot be reached. The instance and its data on the host itself may not be fully cleaned up, leaving orphaned data behind.',
                    },
                  },
                },
              },
            },
            backups: {
              title: 'Backups',
              page: {
                title: 'Database Agent Host Backups',
                toast: {
                  downloadStarted: 'Download started.',
                },
              },
            },
            configuration: {
              title: 'Configuration',
              page: {
                title: 'Configuration',
                section: {
                  initialSetup: 'Initial Setup',
                  liveConfiguration: 'Live Configuration',
                },
                step: {
                  settings: 'Settings',
                  install: 'Apply Configuration',
                  verify: 'Verify Connection',
                },
                description: {
                  placeFile: 'Place this into the configuration file at `/etc/calagopus-db-agent/config.yml` or run',
                  settings: 'These values are used to generate the agent configuration below.',
                  verify: 'Checks that the panel can reach the database agent at the host URL.',
                },
                tooltip: {
                  copyCommand: 'Copy command',
                },
                form: {
                  apiPort: 'API Port',
                  apiPortDescription: 'The port the database agent listens on.',
                },
                button: {
                  save: 'Save Configuration',
                  reveal: 'Reveal Configuration',
                  verify: 'Verify Connection',
                },
                alert: {
                  couldNotReach: 'Could not reach the database agent host: {error}',
                  tokenWarning: 'The configuration below contains the host token. Reveal it only when needed.',
                  portMismatch:
                    'The host URL points at port {connectPort}, but this configuration makes the agent listen on port {apiPort}. Unless a reverse proxy forwards port {connectPort} to the agent, the panel will not be able to reach the host.',
                  verifyTitle: 'Backend to DB Agent',
                  verifyNotTested: 'Not tested yet.',
                  verifySuccess: 'Connection established. The agent responded.',
                  verifyFailed: 'The panel could not reach the host: {error}',
                },
                toast: {
                  applied: 'Configuration applied successfully.',
                  submittedNotApplied: 'Configuration was submitted but not applied.',
                  invalidYaml: 'Invalid YAML: {error}',
                },
              },
            },
            overview: {
              title: 'Overview',
              page: {
                title: 'Database Agent Host Overview',
                status: {
                  deploymentEnabled: 'Deployment Enabled',
                  deploymentDisabled: 'Deployment Disabled',
                  maintenanceEnabled: 'Maintenance Enabled',
                  maintenanceDisabled: 'Maintenance Disabled',
                },
                card: {
                  hostDetails: 'Host Details',
                  systemInfo: 'System Information',
                  resources: 'Allocated Resources',
                  breakdown: 'Allocation Breakdown',
                },
                label: {
                  createdAt: 'Created',
                  version: 'Version',
                  memory: 'Memory',
                  disk: 'Disk',
                  instances: 'Instances',
                  kernelVersion: 'Kernel Version',
                  architecture: 'Architecture',
                  unavailable: 'Unavailable',
                  noLimit: 'No host limit',
                  free: '{size} free',
                  cores: '{cores} cores allocated',
                  other: 'Other ({instances})',
                  unlimitedInstances: '{instances} with no limit',
                  overallocated: 'Overallocated by {size}',
                  noAllocations: 'No instances allocate this resource.',
                },
                badge: {
                  updateAvailable: 'Update Available',
                  latestVersionUnknown: 'Latest Version Unknown',
                },
              },
            },
            statistics: {
              title: 'Statistics',
              page: {
                title: 'Database Agent Host Statistics',
                card: {
                  graphs: 'Graphs',
                },
                label: {
                  cpuThreads: '{model} ({threads} threads)',
                  memory: 'Memory',
                  usedByAgent: '{size} used by the agent',
                  disk: 'Disk',
                  networkIn: 'In: {in}',
                  networkOut: 'Out: {out}',
                },
                chart: {
                  diskIo: 'Disk I/O',
                  diskRead: 'Disk Read',
                  diskWrite: 'Disk Write',
                  networkTraffic: 'Network Traffic',
                  inbound: 'Inbound',
                  outbound: 'Outbound',
                },
                toast: {
                  connectionLost: 'Connection to the database agent host was lost.',
                },
              },
            },
          },
          modal: {
            bulkConfig: {
              title: 'Update Configuration - {hosts}',
              button: {
                apply: 'Apply to {hosts}',
              },
              toast: {
                applied: 'Configuration applied to {hosts}.',
              },
              error: {
                invalidYaml: 'Invalid YAML: {error}',
              },
            },
            upgrade: {
              title: 'Upgrade Database Agent - {name}',
              content:
                'The database agent downloads the release from `{repository}` ({provider}), replaces its binary and restarts. The host is unreachable for a few seconds while it restarts.',
              form: {
                version: 'Version',
                versionDescription: 'A release version such as 1.2.3, or latest for the newest stable release.',
              },
              toast: {
                scheduled: 'Upgrade of {name} to {version} scheduled, the host is restarting.',
                ignored:
                  '{name} ignored the upgrade, its local configuration disables upgrades started from the panel.',
              },
            },
          },
        },
        databaseAgentTemplates: {
          title: 'Database Agent Templates',
          resourceName: 'Database Agent Template',
          dropzone: {
            title: 'Drop some files here to import as Database Agent Templates',
            subtitle: 'Release to start importing',
          },
          toast: {
            imported: 'Database Agent Template imported.',
            parseFailed: 'Failed to parse database agent template: {error}',
          },
          tabs: {
            general: {
              page: {
                titleCreate: 'Create Database Agent Template',
                titleUpdate: 'Update Database Agent Template',
                toast: {
                  exported: 'Database Agent Template exported.',
                },
                version: 'Version {version}',
                form: {
                  dockerImages: 'Docker Images',
                  env: 'Environment Variables',
                  volumes: 'Volumes',
                  socketPath: 'Socket Path',
                  socketPathDescription:
                    'The unix socket file path inside the database container, must match where the configured image actually creates its socket.',
                  imageUid: 'Image UID',
                  imageGid: 'Image GID',
                  memoryDescription: 'The Memory limit of the database container.',
                  memoryTooltip: '0 will not set a limit.',
                  swap: 'Swap',
                  swapDescription: 'The amount of swap to give this database.',
                  swapTooltip: '-1 will not set a limit.',
                  diskDescription: 'The disk limit of the database.',
                  diskTooltip:
                    '0 will not set a limit. This is a soft-limit unless the disk limiter is configured on Wings.',
                  cpu: 'CPU Limit (%)',
                  cpuDescription: 'The CPU limit in % that the database can use.',
                  cpuTooltip: '1 thread = 100%. 0 will not set a limit.',
                  ioWeight: 'IO Weight',
                  ioWeightDescription: 'The relative IO Weight of the database container compared to other containers.',
                  ioWeightTooltip: '0-1000. May not work on all systems.',
                },
                modal: {
                  delete: {
                    title: 'Confirm Database Agent Template Deletion',
                  },
                },
              },
            },
            instances: {
              title: 'Instances',
              page: {
                title: 'Instances',
                outdated: 'Outdated',
                button: {
                  applyUpdates: 'Apply Updates',
                  applyAllUpdates: 'Update All Outdated',
                },
                toast: {
                  updated: 'Applied template updates to {instances}.',
                },
                modal: {
                  applyUpdates: {
                    title: 'Apply Template Updates',
                    content:
                      'This will push the current configuration of **{name}** to the {count} selected instances. Instances will be restarted to apply the new configuration. Locked instances and instances on hosts in maintenance mode are skipped.',
                    contentAll:
                      'This will push the current configuration of **{name}** to every outdated instance, including instances not shown by the current search. Instances will be restarted to apply the new configuration. Locked instances and instances on hosts in maintenance mode are skipped.',
                  },
                },
              },
            },
          },
        },
        oAuthProviders: {
          title: 'OAuth Providers',
          resourceName: 'OAuth Provider',
          dropzone: {
            title: 'Drop some files here to import as OAuth Providers',
            subtitle: 'Release to start importing',
          },
          table: {
            columns: {
              loginOnly: 'Login Only',
              linkViewable: 'Link Viewable',
              userManageable: 'User Manageable',
            },
          },
          toast: {
            imported: 'OAuth Provider imported.',
            parseFailed: 'Failed to parse OAuth provider: {error}',
          },
          tabs: {
            general: {
              page: {
                titleCreate: 'Create OAuth Provider',
                titleUpdate: 'Update OAuth Provider',
                card: {
                  redirectUrl: {
                    title: 'Redirect URL',
                    unavailable: 'Available after creation',
                  },
                },
                form: {
                  clientId: 'Client Id',
                  clientSecret: 'Client Secret',
                  clientSecretDescription: 'Leave empty for public clients that authenticate with PKCE only.',
                  authUrl: 'Auth URL',
                  tokenUrl: 'Token URL',
                  infoUrl: 'Info URL',
                  infoUrls: 'Additional Info URLs',
                  infoUrlsDescription:
                    'Extra endpoints fetched with the access token on every login, usable as a source in mapping matchers. A 404 response counts as absent, any other error fails the login.',
                  basicAuth: 'Basic Auth',
                  basicAuthDescription:
                    'Uses HTTP Basic Authentication to transmit the client id and secret, not common anymore.',
                  pkce: 'PKCE',
                  pkceDescription:
                    'Sends a Proof Key for Code Exchange (S256) with every login, supported by most modern providers.',
                  scopes: 'Scopes',
                  scopesDescription:
                    'The OAuth2 scopes to request, make sure to include scopes for email and profile info when needed.',
                  identifierPath: 'Identifier Path',
                  identifierPathDescription:
                    'The path used to extract the unique user identifier from the Info URL response (https://serdejsonpath.live).',
                  emailPath: 'Email Path',
                  emailPathDescription:
                    'The path used to extract the email from the Info URL response (https://serdejsonpath.live).',
                  usernamePath: 'Username Path',
                  usernamePathDescription:
                    'The path used to extract the username from the Info URL response (https://serdejsonpath.live).',
                  nameFirstPath: 'First Name Path',
                  nameFirstPathPlaceholder: 'First Name URL',
                  nameFirstPathDescription:
                    'The path used to extract the first name from the Info URL response (https://serdejsonpath.live).',
                  nameLastPath: 'Last Name Path',
                  nameLastPathDescription:
                    'The path used to extract the last name from the Info URL response (https://serdejsonpath.live).',
                  avatarUrlTemplate: 'Avatar URL Template',
                  avatarUrlTemplateDescription:
                    'The URL to import the avatar from, with {placeholder} placeholders filled in from the Info URL response (https://serdejsonpath.live). Leave empty to never import avatars. Providers that return a whole avatar URL only need the placeholder on its own, such as {example}.',
                  avatarOverwrite: 'Overwrite Existing Avatars',
                  avatarOverwriteDescription:
                    'Re-imports the avatar on every login, replacing one the user set themselves. Off, the avatar is only imported for users that do not have one.',
                  loginOnly: 'Only allow Login',
                  loginBypassTwoFactor: 'Bypass 2FA on Login',
                  loginBypassTwoFactorDescription:
                    'Allows users logging in with this provider to bypass their panel 2FA.',
                  linkViewable: 'Link Viewable to User',
                  linkViewableDescription: 'Allows the user to see the connection and its identifier in the client UI.',
                  userManageable: 'Link Manageable by User',
                  userManageableDescription: 'Allows the user to connect and disconnect with this provider.',
                },
                button: {
                  discover: 'Import from OpenID Discovery',
                },
                toast: {
                  exported: 'OAuth Provider exported.',
                  discovered: 'Provider settings imported. Enter the client id and secret to finish.',
                },
                modal: {
                  delete: {
                    title: 'Confirm OAuth Provider Deletion',
                  },
                  discover: {
                    title: 'Import from OpenID Discovery',
                    url: 'Issuer URL',
                    urlDescription:
                      'The issuer URL or its full /.well-known/openid-configuration URL. Providers on a private network are blocked unless APP_BLOCKED_CIDRS allows them.',
                  },
                },
              },
            },
            mappings: {
              title: 'Mappings',
              page: {
                title: 'OAuth Provider Mappings',
                table: {
                  columns: {
                    matcher: 'Matcher',
                  },
                },
                enum: {
                  mappingType: {
                    role: 'Role',
                    serverSubuser: 'Server Subuser',
                  },
                  matcherType: {
                    none: 'None (Always applies)',
                    never: 'Never (Applies to nothing)',
                    and: 'AND (All must match)',
                    or: 'OR (Any must match)',
                    not: 'NOT (Must not match)',
                    scopes: 'Granted Scopes',
                    fieldExists: 'Field Exists',
                    fieldEquals: 'Field Equals',
                    fieldContains: 'Field Contains',
                    fieldStartsWith: 'Field Starts With',
                    fieldEndsWith: 'Field Ends With',
                  },
                },
                toast: {
                  created: 'OAuth provider mapping created.',
                  updated: 'OAuth provider mapping updated.',
                  deleted: 'OAuth provider mapping deleted.',
                },
                button: {
                  addMatcher: 'Add Matcher',
                },
                matcher: {
                  allMustMatch: 'All matchers must match:',
                  anyMustMatch: 'Any matcher must match:',
                  mustNotMatch: 'Matcher must not match:',
                },
                form: {
                  matcher: 'Matcher',
                  matcherDescription: 'Decides whether this mapping applies to a user logging in with this provider.',
                  matcherType: 'Matcher Type',
                  scopes: 'Scopes',
                  scopesDescription: 'OAuth scopes that must all have been granted for this matcher to match.',
                  source: 'Source',
                  sourceDescription:
                    'The response the path is evaluated against. A source that responded with 404 never matches.',
                  sourceInfoUrl: 'Info URL',
                  path: 'Field Path',
                  pathDescription:
                    'The path used to extract the compared field from the source response (https://serdejsonpath.live).',
                  equals: 'Equals',
                  contains: 'Contains',
                  startsWith: 'Starts With',
                  endsWith: 'Ends With',
                  revokeUnmatched: 'Revoke when not matched',
                  revokeUnmatchedDescription:
                    'Removes the assigned role or server subuser again when the matcher no longer matches on a later login.',
                  mappingType: 'Mapping Type',
                  role: 'Role',
                  permissions: 'Permissions',
                },
                modal: {
                  add: {
                    title: 'Add OAuth Provider Mapping',
                  },
                  edit: {
                    title: 'Edit OAuth Provider Mapping',
                  },
                  delete: {
                    title: 'Delete OAuth Provider Mapping',
                    content: 'Are you sure you want to delete this mapping? This action cannot be undone.',
                  },
                },
              },
            },
            users: {
              title: 'Users',
              identifierLookup: {
                button: 'Find by Identifier',
                modal: {
                  title: 'Look Up by Identifier',
                  form: {
                    identifier: 'Identifier',
                    identifierPlaceholder: 'e.g. email or username',
                    search: 'Search',
                  },
                  result: {
                    title: 'User Found',
                    username: 'Username',
                    email: 'Email',
                    identifier: 'Identifier',
                    viewUser: 'View User',
                  },
                  notFound: 'No user found with that identifier.',
                },
              },
              page: {
                title: 'OAuth Provider Users',
                table: {
                  columns: {
                    user: 'User',
                  },
                },
              },
            },
          },
        },
        backupConfigurations: {
          title: 'Backup Configurations',
          resourceName: 'Backup Configuration',
          table: {
            columns: {
              disk: 'Disk',
            },
          },
          tabs: {
            general: {
              page: {
                titleCreate: 'Create Backup Configuration',
                titleUpdate: 'Update Backup Configuration',
                alert: {
                  ddupBak:
                    'Ddup-Bak is Technology Preview software, it is technically not recommended for production use. If you acknowledge, sail ahead as you wish.',
                  btrfs:
                    'Btrfs requires additional setup on the node to work, please [see the documentation]({docsUrl}) for more details.',
                  zfs: 'ZFS requires additional setup on the node to work, please [see the documentation]({docsUrl}) for more details.',
                  pbs: 'The provided API token needs the following datastore ACLs: **DatastoreAudit** for usage and listing, **DatastoreBackup** for writing backups, and **DatastoreAdmin** (or equivalent prune/delete permissions) if backup deletion or pruning is enabled.',
                },
                form: {
                  backupDisk: 'Backup Disk',
                  maintenanceEnabledDescription:
                    'If enabled, any server using this backup configuration will not be able to create new backups, or manage existing ones.',
                  shared: 'Shared',
                  sharedDescription:
                    'If enabled, backups on this backup configuration will not be transferred between nodes, they will be assumed to be accessible by all nodes.',
                },
                modal: {
                  delete: {
                    title: 'Confirm Backup Configuration Deletion',
                    alert: {
                      detachWarning:
                        'Existing backups made with this configuration will be detached from it and can no longer be restored or downloaded. Prefer editing the configuration over deleting it.',
                    },
                  },
                  removeProvider: {
                    title: 'Confirm Provider Settings Removal',
                    content:
                      'This will remove the **{provider}** settings when saving. Any existing backups relying on these configuration options will stop working.',
                  },
                  test: {
                    title: 'Test Backup Configuration',
                    content:
                      'Checks the current form values from the selected node without saving them. For Btrfs and ZFS only the tooling and filesystem are checked, server volumes are verified once a backup runs.',
                    run: 'Run Test',
                    successful: 'The node can use this backup configuration, the test took {duration}.',
                    failed: 'The test failed after {duration}.',
                  },
                },
                s3: {
                  title: 'S3 Settings',
                  form: {
                    partSize: 'Part Size',
                    compressionType: 'Compression Type',
                    pathStyle: 'Using path-style URLs',
                  },
                },
                restic: {
                  title: 'Restic Settings',
                  form: {
                    repository: 'Repository',
                    retryLockSeconds: 'Retry Lock Seconds',
                    environmentVariables: 'Environment Variables',
                    cronSchedule: 'Cron Schedule',
                    cronScheduleDescription: 'Format: second minute hour day month weekday.',
                    nodes: 'Nodes',
                    nodesPlaceholder: 'Select nodes',
                  },
                  pruneJobs: {
                    title: 'Prune Jobs',
                    description:
                      'Scheduled restic prune runs. Each job runs on the configured nodes following its cron schedule.',
                    button: {
                      add: 'Add Prune Job',
                    },
                  },
                },
                pbs: {
                  title: 'Proxmox Backup Server Settings',
                  form: {
                    url: 'Server URL',
                    datastore: 'Datastore',
                    namespace: 'Namespace',
                    tokenId: 'Token ID',
                    tokenSecret: 'Token Secret',
                    fingerprint: 'TLS Certificate Fingerprint',
                    fingerprintDescription:
                      'Pins the connection to this certificate. Leave empty to validate the certificate against the system trust store instead.',
                    backupIdPrefix: 'Backup ID Prefix',
                  },
                },
                kopia: {
                  title: 'Kopia Settings',
                  form: {
                    url: 'Kopia Server URL',
                    fingerprint: 'TLS Certificate Fingerprint',
                    fingerprintDescription:
                      'Pins the connection to this certificate. Leave empty to validate the certificate against the system trust store instead.',
                    tags: 'Backup Tags',
                  },
                },
              },
            },
            stats: {
              title: 'Stats',
              page: {
                title: 'Backup Configuration Stats',
                card: {
                  title: 'Backup Statistics',
                },
                period: {
                  allTime: 'All Time',
                  today: 'Today',
                  week: 'This Week',
                  month: 'This Month',
                },
                periodLabel: {
                  allTime: 'all time',
                  today: 'today',
                  week: 'this week',
                  month: 'this month',
                },
                stat: {
                  total: 'Total backups {period}',
                  successful: 'Successful backups {period}',
                  failed: 'Failed backups {period}',
                  deleted: 'Deleted backups {period}',
                },
              },
            },
            backups: {
              title: 'Backups',
              page: {
                title: 'Backup Configuration Backups',
                toast: {
                  downloadStarted: 'Download started.',
                },
              },
            },
            locations: {
              title: 'Locations',
              page: {
                title: 'Backup Configuration Locations',
              },
            },
            nodes: {
              title: 'Nodes',
              page: {
                title: 'Backup Configuration Nodes',
              },
            },
            servers: {
              title: 'Servers',
              page: {
                title: 'Backup Configuration Servers',
              },
            },
          },
        },
        systemBackupPolicies: {
          title: 'System Backup Policies',
          resourceName: 'System Backup Policy',
          badge: {
            runPending: 'Run pending',
          },
          table: {
            columns: {
              cron: 'Schedule',
              backups: 'Backups',
            },
          },
          form: {
            backupConfigurationPlaceholder: 'Inherit from Server',
            kind: 'Backup Kind',
            kindDescription:
              'Server backups archive the server files. Database backups dump the databases of a server database instance. This cannot be changed later.',
            kindLockedDescription: 'The backup kind is chosen when the policy is created and cannot be changed.',
            cron: 'Schedule',
            cronDescription: 'Cron expression (with seconds) that determines when backups are taken, in UTC.',
            parallelism: 'Parallelism',
            parallelismDescription: 'Maximum number of backups this policy runs at the same time on a single node.',
            enabledDescription: 'Disabled policies keep their backups but do not take new ones.',
          },
          tabs: {
            general: {
              page: {
                titleCreate: 'Create System Backup Policy',
                titleUpdate: 'Update System Backup Policy',
                button: {
                  runNow: 'Run Now',
                },
                toast: {
                  triggered: 'Run requested. Backups will be taken shortly.',
                },
                modal: {
                  trigger: {
                    title: 'Confirm Manual Run',
                    content:
                      'Are you sure you want to run **{name}** now? Every covered server without a backup from this run yet will be backed up.',
                  },
                  delete: {
                    title: 'Confirm System Backup Policy Deletion',
                    form: {
                      deleteBackups: 'Do you want to delete backups created by this policy?',
                    },
                    alert: {
                      deleteBackupsWarning:
                        'All backups created by this policy will be permanently deleted from their storage backends.',
                      releaseWarning:
                        'Backups created by this policy will become regular server backups. They will count towards each server backup limit and follow standard rotation.',
                    },
                  },
                },
              },
            },
            backups: {
              title: 'Backups',
              page: {
                title: 'System Backup Policy Backups',
                toast: {
                  downloadStarted: 'Download started.',
                },
              },
            },
            locations: {
              title: 'Locations',
              page: {
                title: 'System Backup Policy Locations',
                toast: {
                  added: 'Location added.',
                  removed: 'Location removed.',
                },
                modal: {
                  add: {
                    title: 'Add Location',
                  },
                  remove: {
                    title: 'Confirm Location Removal',
                    content: 'Are you sure you want to remove **{name}** from **{policy}**?',
                  },
                },
              },
            },
            nodes: {
              title: 'Nodes',
              page: {
                title: 'System Backup Policy Nodes',
                toast: {
                  added: 'Node added.',
                  removed: 'Node removed.',
                },
                modal: {
                  add: {
                    title: 'Add Node',
                  },
                  remove: {
                    title: 'Confirm Node Removal',
                    content: 'Are you sure you want to remove **{name}** from **{policy}**?',
                  },
                },
              },
            },
            databaseAgentHosts: {
              title: 'Database Agent Hosts',
              page: {
                title: 'System Backup Policy Database Agent Hosts',
                toast: {
                  added: 'Database agent host added.',
                  removed: 'Database agent host removed.',
                },
                modal: {
                  add: {
                    title: 'Add Database Agent Host',
                  },
                  remove: {
                    title: 'Confirm Database Agent Host Removal',
                    content: 'Are you sure you want to remove **{name}** from **{policy}**?',
                  },
                },
              },
            },
            servers: {
              title: 'Servers',
              page: {
                title: 'System Backup Policy Servers',
                toast: {
                  added: 'Server added.',
                  removed: 'Server removed.',
                },
                modal: {
                  add: {
                    title: 'Add Server',
                  },
                  remove: {
                    title: 'Confirm Server Removal',
                    content: 'Are you sure you want to remove **{name}** from **{policy}**?',
                  },
                },
              },
            },
          },
        },
        mounts: {
          title: 'Mounts',
          resourceName: 'Mount',
          tabs: {
            general: {
              page: {
                titleCreate: 'Create Mount',
                titleUpdate: 'Update Mount',
                alert:
                  'Mounts are a powerful and potentially dangerous feature. Improper use can lead to data loss or security vulnerabilities (including container escapes). Make sure you understand the implications of using mounts before creating or updating them.',
                form: {
                  userMountable: 'User Mountable',
                },
                modal: {
                  delete: {
                    title: 'Confirm Mount Deletion',
                  },
                },
              },
            },
            eggs: {
              title: 'Eggs',
              page: {
                title: 'Mount Eggs',
                toast: {
                  added: 'Mount Egg added.',
                  removed: 'Mount Egg deleted.',
                },
                modal: {
                  add: {
                    title: 'Add Mount Egg',
                    form: {
                      egg: 'Egg',
                    },
                  },
                  remove: {
                    title: 'Confirm Mount Egg Removal',
                    content: 'Are you sure you want to remove the mount **{mount}** from **{name}**?',
                  },
                },
              },
            },
            nodes: {
              title: 'Nodes',
              page: {
                title: 'Mount Nodes',
                toast: {
                  added: 'Mount Node added.',
                  removed: 'Mount Node deleted.',
                },
                modal: {
                  add: {
                    title: 'Add Mount Node',
                  },
                  remove: {
                    title: 'Confirm Mount Node Removal',
                    content: 'Are you sure you want to remove the mount **{mount}** from **{name}**?',
                  },
                },
              },
            },
            servers: {
              title: 'Servers',
              page: {
                title: 'Mount Servers',
              },
            },
          },
        },
        devices: {
          title: 'Devices',
          resourceName: 'Device',
          tabs: {
            general: {
              page: {
                titleCreate: 'Create Device',
                titleUpdate: 'Update Device',
                alert:
                  'Devices are a powerful and potentially dangerous feature. Improper use can lead to data loss or security vulnerabilities (including container escapes). Make sure you understand the implications of using devices before creating or updating them.',
                form: {
                  userAttachable: 'User Attachable',
                  permissions: 'Permissions',
                  permissionsDescription: 'Device access: r for read, w for write, and m for creating device nodes.',
                },
                modal: {
                  delete: {
                    title: 'Confirm Device Deletion',
                  },
                },
              },
            },
            eggs: {
              title: 'Eggs',
              page: {
                title: 'Device Eggs',
                toast: {
                  added: 'Device Egg added.',
                  removed: 'Device Egg deleted.',
                },
                modal: {
                  add: {
                    title: 'Add Device Egg',
                    form: {
                      egg: 'Egg',
                    },
                  },
                  remove: {
                    title: 'Confirm Device Egg Removal',
                    content: 'Are you sure you want to remove the device **{device}** from **{name}**?',
                  },
                },
              },
            },
            nodes: {
              title: 'Nodes',
              page: {
                title: 'Device Nodes',
                toast: {
                  added: 'Device Node added.',
                  removed: 'Device Node deleted.',
                },
                modal: {
                  add: {
                    title: 'Add Device Node',
                  },
                  remove: {
                    title: 'Confirm Device Node Removal',
                    content: 'Are you sure you want to remove the device **{device}** from **{name}**?',
                  },
                },
              },
            },
            servers: {
              title: 'Servers',
              page: {
                title: 'Device Servers',
              },
            },
          },
        },
        roles: {
          title: 'Roles',
          resourceName: 'Role',
          table: {
            columns: {
              serverPermissions: 'Server Permissions',
              adminPermissions: 'Admin Permissions',
            },
          },
          tabs: {
            general: {
              page: {
                titleCreate: 'Create Role',
                titleUpdate: 'Update Role',
                alert: {
                  impersonate:
                    'This role has the `users.impersonate` permission, which allows users with this role to impersonate any other user, including administrators. Be cautious when assigning this permission to roles with less trusted users.',
                  // plugged.host
                  settings:
                    "This role can change the panel's settings (economy, neo, ads, mail and the rest). Staff who should not touch them need neither `settings.update`, `email-templates.update` nor `extensions.manage`: **Staff Preset** leaves them out.",
                },
                // plugged.host
                button: {
                  staffPreset: 'Staff Preset',
                },
                form: {
                  requireTwoFactor: 'Require Two Factor',
                  requireTwoFactorDescription: 'Require users with this role to use two factor authentication.',
                  serverPermissions: 'Server Permissions',
                  adminPermissions: 'Admin Permissions',
                },
                modal: {
                  delete: {
                    title: 'Confirm Role Deletion',
                  },
                },
              },
            },
            users: {
              title: 'Users',
              page: {
                title: 'Role Users',
              },
            },
          },
        },
        activity: {
          title: 'Activity',
        },
      },
      server: {
        staff: {
          access: 'Access',
          title: 'Staff access',
          help: 'Full access for 24 hours. You can revoke it at any time.',
          reason: 'Reason',
          request: 'Request access',
          pending: 'Pending',
          approved: 'Approved',
          denied: 'Denied',
          revoked: 'Revoked',
          expired: 'Expired',
          until: 'Until',
          approve: 'Approve 24h',
          deny: 'Deny',
          extend: 'Extend 24h',
          revoke: 'Revoke',
          notice: 'Staff requested access to {server}.',
        },
        viewAdmin: {
          title: 'View in Admin Area',
        },
        selector: {
          title: 'Select a Server',
          description: 'Choose which server you want to navigate to.',
          descriptionWithPage: 'Select a server to go to **{page}**.',
        },
        console: {
          title: 'Console',
          input: {
            placeholder: 'Type a command...',
            placeholderOffline: 'Server Offline...',
            offlineTitle: "Can't send command when the server is Offline",
            ariaLabel: 'Console command input.',
            prefixPlaceholder: 'Prefix, e.g. "say "',
          },
          toast: {
            installCancelled: 'Server install cancelled.',
            transferCancelled: 'Server transfer cancelled.',
          },
          modal: {
            sshDetails: {
              title: 'SSH Details',
              form: {
                command: 'SSH Command',
              },
              launch: 'Launch',
            },
          },
          notification: {
            suspended:
              'Your Server is currently suspended. No actions can be performed until the suspension is lifted.',
            suspendedAdmin:
              'This server is currently suspended. Since you are an administrator, you can still access the server, but actions are limited.',
            nodeMaintenance: 'Your Server is on a node that is currently under maintenance.',
            transferring: 'Your Server is currently being transferred to another node.',
            restoringBackup: 'Your Server is currently restoring from a backup. Please wait...',
            installing: 'Your Server is currently being installed. Please wait...',
            pendingRestart:
              'Your Server has pending changes that require a restart. Please restart your server to apply these changes.',
          },
          // plugged.host: an install that runs far too long (InstallStuck.tsx)
          installStuck: {
            content:
              'This is taking much longer than it should, so the install is probably stuck. You can start it over or delete the server.',
            reinstall: {
              button: 'Reinstall',
              title: 'Start the install over?',
              content: 'The install runs again from the start. Files the install already wrote may be replaced.',
            },
            toast: {
              reinstalling: 'The install has started over.',
            },
          },
          message: {
            serverMarkedAs: 'Server marked as {state}...',
            installFailed: 'Installation has failed.',
            installCompleted: 'Installation has completed successfully.',
            transferFailed: 'Transfer has failed.',
            transferCompleted: 'Transfer has completed successfully. Reconnecting to server...',
            pullingImage: "Your Server is currently pulling it's docker image. Please wait...",
            pulling: 'Pulling',
            extracting: 'Extracting',
          },
          tooltip: {
            search: 'Search',
            sshDetails: 'SSH Details',
            commandHistory: 'Command History',
            decreaseFontSize: 'Decrease Font Size',
            increaseFontSize: 'Increase Font Size',
            copySelection: 'Copy Selection',
            popout: 'Open in Separate Window',
            commandPrefix: 'Command Prefix',
          },
          search: {
            previous: 'Previous Match',
            next: 'Next Match',
          },
          quickAction: {
            search: 'Search Console',
            scrollToBottom: 'Scroll to Bottom',
            popout: 'Pop Out Console',
          },
          popout: {
            windowTitle: 'Console',
            returnHint: 'This console is running in its own window. You can close it at any time.',
          },
          drawer: {
            commandHistory: {
              title: 'Command History',
              detailTitle: 'Command Details',
              noCommands: 'No commands found.',
              copyButton: 'Copy Command',
              sendButton: 'Send Command',
              commandSent: 'Command sent successfully.',
            },
          },
          feature: {
            eula: {
              title: 'Minecraft EULA Agreement',
              content:
                'The Minecraft server requires you to accept the [Minecraft End User License Agreement](https://minecraft.net/eula) before it can start.',
              contentDetails:
                'By clicking "Accept EULA", you agree to the terms of the Minecraft EULA and the **eula.txt** file will be updated to **eula=true**.',
              toast: {
                accepted: 'EULA accepted successfully.',
              },
              button: {
                accept: 'Accept EULA',
              },
            },
            javaVersion: {
              title: 'Unsupported Java Version',
              content: 'This server is currently running an unsupported version of Java and cannot be started.',
              contentDetails:
                'Please select a supported Docker image from the list below to continue starting the server.',
              toast: {
                updated: 'Docker image updated successfully.',
              },
              button: {
                update: 'Update Docker Image',
              },
            },
            // plugged.host: the pid_limit egg feature (PidLimitModalFeature.tsx)
            pidLimit: {
              titleAdmin: 'Memory or process limit reached',
              titleUser: 'Possible resource limit reached',
              contentAdmin:
                'This server has reached the maximum process or memory limit. Raising `container_pid_limit` under `docker` in the Wings configuration, `config.yml`, might help.',
              contentAdminRestart: '**Wings must be restarted for the change to take effect.**',
              contentUser:
                'This server is trying to use more resources than it has. Please contact the administrator and give them the error below.',
            },
          },
          details: {
            name: 'Name',
            status: 'Status',
            statusUptime: '{state} ({uptime})',
            address: 'Address',
            port: 'Port',
            cpu: 'CPU',
            memory: 'Memory',
            disk: 'Disk',
            networkIn: 'Network (In)',
            networkOut: 'Network (Out)',
            networkDetails: '{total} total · {packets} pps',
            normalizeCpuLoad: 'Normalize CPU Load (shifted to max 100%)',
          },
          power: {
            killTooltip: 'This can result in data corruption and/or data loss!',
            modal: {
              forceStop: {
                title: 'Forcibly Stop Process',
                content: 'Forcibly stopping a server can lead to data corruption.',
              },
            },
          },
          stats: {
            cpu: 'CPU',
            memory: 'Memory',
            offline: 'Server is offline',
            connecting: 'Connecting...',
          },
          socketConnected: 'Connected ({ping}ms ping)',
          socketDisconnected: 'Disconnected',
        },
        files: {
          empty: {
            title: 'Empty Directory',
            description: 'There is nothing in this directory yet. Upload files or create new ones to fill it.',
            descriptionReadOnly: 'There is nothing in this directory yet.',
            filtered: 'No files match.',
          },
          title: 'Files',
          subtitle: 'Manage, download and edit your files.',
          searchPlaceholder: 'Search this folder…',
          editorNotFound: {
            title: 'Not Found',
            content: 'Editor not found.',
          },
          view: {
            list: 'List',
            tree: 'Tree',
          },
          searchPreview: {
            expand: 'Expand content preview for {file}',
            collapse: 'Collapse content preview for {file}',
            lines: 'Lines {start}-{end}',
            loading: 'Loading preview...',
            empty: 'Empty file',
            unavailable: 'Preview unavailable',
            noContext: 'Match found, preview unavailable',
            moreMatches: 'More matches not shown',
            restricted: 'Content permission required',
          },
          tree: {
            empty: 'This folder is empty',
            loadMore: 'Load more',
            retry: 'Retry',
            reload: 'Reload files',
            show: 'Show file tree',
            hide: 'Hide file tree',
            searchPlaceholder: 'Search files...',
            noSearchResults: 'No matching files',
            upload: 'Upload',
            uploadFromComputer: 'Upload from computer',
            uploadFromUrl: 'Upload from URL',
            selectItem: 'Select {name}',
            deselectItem: 'Deselect {name}',
            selectFileToOpen: 'Select a file from the tree to open it.',
            noEditorAvailable: 'No editor is available for this file type.',
            editorTabsLabel: 'Open files',
            closeEditorTab: 'Close {name}',
            closeOtherTabs: 'Close Others',
            closeTabsToRight: 'Close to the Right',
            closeSavedTabs: 'Close Saved',
            closeAllTabs: 'Close All',
            revealInTree: 'Reveal in Tree',
            revealNotFound: 'Could not find {path} in the file tree.',
            unsavedTab: '{name} has unsaved changes',
            dropToSplit: 'Drop to open in a new editor pane',
            resizeEditorPanes: 'Resize editor panes',
            resizeFileTree: 'Resize file tree',
            selectPane: 'Select editor pane',
            editorPane: 'Editor pane {number}',
          },
          titleEditorViewing: 'Viewing {file}',
          titleEditorPlaying: 'Playing {file}',
          titleEditorEditing: 'Editing {file}',
          titleEditorNew: 'New File',
          titleDiffRevisionVsCurrent: '{file} - Revision #{revision} vs Current',
          titleDiffRevisionVsRevision: '{file} - Revision #{previousRevision} vs #{revision}',
          table: {
            columns: {
              modified: 'Modified',
            },
          },
          diskUsage: {
            details: '{used} of {total} used ({percentage}%)',
          },
          button: {
            new: 'New',
            connect: 'Connect',
            connectSftp: 'via SFTP',
            connectVscode: 'via VS Code',
            open: 'Open',
            openInNewTab: 'Open in New Tab',
            openInPopup: 'Open in Popup',
            openInVirtualWindow: 'Open in Virtual Window',
            rename: 'Rename',
            copy: 'Copy',
            fingerprint: 'Fingerprint',
            permissions: 'Permissions',
            extract: 'Extract',
            archive: 'Archive',
            more: 'More',
            moveToTrash: 'Move to Trash',
            deletePermanently: 'Delete Permanently',
            trash: 'Trash',
            emptyTrash: 'Empty Trash',
            backToFiles: 'Back to Files',
            restoreTo: 'Restore to...',
            remoteCopy: 'Remote Copy',
            search: 'Advanced search',
            exitBackup: 'Exit Backup',
            fileFromEditor: 'File from Editor',
            newFolder: 'New folder',
            newFile: 'New file',
            upload: 'Upload',
            directory: 'Directory',
            symlink: 'New symlink',
            fileFromPull: 'New from URL',
            fileFromUpload: 'Upload files',
            directoryFromUpload: 'Upload folder',
            viewDiff: 'View Diff',
            openInEditor: 'Open in Editor',
            editorActions: 'Editor Actions',
            loadDisk: 'Load Disk Version',
            keepEditor: 'Keep Editor Version',
          },
          quickAction: {
            newFile: 'New File',
            keepFileOpen: 'Keep File Open',
            copyFilePath: 'Copy Active File Path',
            searchTree: 'Search Tree',
            refreshTree: 'Refresh Tree',
            switchToList: 'Switch to List View',
            switchToTree: 'Switch to Tree View',
            newDirectory: 'New Directory',
            pullFile: 'Pull File from URL',
            uploadFiles: 'Upload Files',
            uploadDirectory: 'Upload Directory',
            search: 'Search Files',
            largestDirectories: 'Analyze directory sizes',
            incompleteUploads: 'Review Incomplete Uploads',
            parentDirectory: 'Go to Parent Directory',
            copyPath: 'Copy Current Path',
            exitBackup: 'Exit Backup Browsing',
            connectSftp: 'Connect via SFTP',
            connectVscode: 'Open in VS Code',
            cancelPaste: 'Cancel Pending Copy or Move',
            downloadSelection: 'Download Selection',
            copySelection: 'Copy Selection',
            moveSelection: 'Move Selection',
            remoteCopySelection: 'Copy Selection to another Server',
            archiveSelection: 'Archive Selection',
            extractSelection: 'Extract Archive',
            renameSelection: 'Rename Selection',
            permissionsSelection: 'Change Permissions',
            fingerprintSelection: 'Show File Fingerprint',
            deleteSelection: 'Delete Selection',
            trashSelection: 'Move Selection to Trash',
            openTrash: 'Open Trash',
            saveFile: 'Save File',
            createFile: 'Create File',
          },
          actionBar: {
            copyHere: 'Copy {files} here',
            moveHere: 'Move {files} here',
            selected: '{count} selected',
          },
          searchBanner: {
            resultsTitle: 'Search Results ({files} found)',
            emptyTitle: 'No Files Matched',
            root: 'Root:',
            query: 'Query:',
            included: 'Included:',
            excluded: 'Excluded:',
            content: 'Content:',
            caseSensitive: 'Case sensitive',
            maxSearchSize: 'Files above {size} are skipped',
            oversizedIncluded: 'Files above {size} are listed without being searched',
            size: 'Size:',
            edit: 'Edit Search',
          },
          upload: {
            by: 'by {user}',
            banner: {
              title: 'Incomplete Uploads',
              content: 'Some uploads to this server never finished and their partial files are still on disk.',
              review: 'Review Uploads',
            },
          },
          operations: {
            compressing: 'Compressing {files} from {path}',
            decompressing: 'Decompressing {path}',
            pulling: 'Pulling {destination}',
            copying: 'Copying {path} to {destination}',
            copyingMany: 'Copying {files}',
            receivingRemote: 'Receiving {files} from remote server',
            receivingRemoteFrom: 'Receiving {files} from {server}',
            sendingRemote: 'Sending {files} to remote server',
            sendingRemoteTo: 'Sending {files} to {server}',
            exportingBackup: 'Exporting backup to {destination}',
            cancelAllOperations: 'Cancel All Operations',
          },
          dropzone: {
            title: 'Drop files or folders here to upload',
            subtitle: 'Release to start uploading',
          },
          settings: {
            view: 'View',
            clickOnce: 'Click once to open file or folder',
            preferPhysicalSize: 'Show physical size instead of logical size',
            editorMinimap: 'Show File Minimap',
            editorLineOverflow: 'Wrap Line Overflow',
            editorFontSize: 'Editor Font Size',
            editorEngine: 'Editor Engine',
            editorPreviewTabs: 'Preview files in tree tabs',
            editorPreviewTabsDescription: 'Edit or double-click a tab to keep it open.',
            alwaysOverwrite: 'Always overwrite existing files',
            alwaysOverwriteDescription: 'Skip the conflict prompt when uploading, copying or pasting.',
            vscodeUriScheme: 'VS Code URI Scheme',
            imageViewerSmoothing: 'Smoothen Image (Anti-Aliasing)',
          },
          alert: {
            collabConflictChanged: 'This file has been changed on disk outside of the editor (e.g. via SFTP).',
            collabConflictDeleted: 'This file has been deleted on disk outside of the editor.',
          },
          toast: {
            operationCancelled: 'Operation cancelled',
            allOperationsCancelled: 'All operations have been cancelled.',
            copyingStarted: '{files} started copying.',
            filesCouldNotBeMoved: 'Files could not be moved.',
            filesMoved: '{files} moved.',
            moveUndone: 'Move of {files} undone.',
            moveCouldNotBeUndone: 'Move could not be undone.',
            downloadStarted: 'Download started.',
            filesDeleted: 'Files have been deleted.',
            filesTrashed: '{files} moved to the trash.',
            filesTrashedPartiallyDeleted: '{files} moved to the trash, {deleted} deleted permanently.',
            trashUndone: '{files} restored from the trash.',
            trashCouldNotBeUndone: 'Files could not be restored from the trash.',
            archiveCreationStarted: 'Archive creation has begun.',
            decompressionStarted: 'Archive extraction has started.',
            fileCopyingStarted: 'File copying has started.',
            fileCopyingStartedMany: 'File copying to {servers} has started.',
            fileCopyingStartedPartial: 'File copying to {successfulServers} has started. {failedServers} failed:',
            fileInfoRetrieved: 'File information retrieved successfully.',
            filePullingStarted: 'File pulling has started.',
            fileRenamed: 'File has been renamed.',
            fileCouldNotBeRenamed: 'File could not be renamed.',
            closeDestinationBeforeRename: 'Close the editor tab for the destination file before renaming.',
            closeDestinationBeforeCreate: 'Close the editor tab for the destination file before creating this file.',
            closeTabsBeforeBulkRename: 'Close affected editor tabs before renaming overlapping paths.',
            filesRenamed: '{files} renamed.',
            renameUndone: 'Rename undone.',
            renameCouldNotBeUndone: 'Rename could not be undone.',
            permissionsUpdated: 'Permissions have been updated.',
            permissionsUpdatedMany: 'Permissions have been updated for {files}.',
            permissionsCouldNotBeUpdated: 'Permissions could not be updated.',
            permissionsRestored: 'Permissions restored.',
            permissionsCouldNotBeRestored: 'Permissions could not be restored.',
            fileSaved: 'File has been saved.',
            collabSaveTimeout: 'The file could not be saved, the daemon did not respond in time.',
            fileTooLargeToOpen: 'This file is too large to open in the file manager.',
          },
          tooltip: {
            settings: 'Settings',
            advancedSearch: 'Advanced search',
            fileHistory: 'File History',
            revertToDisk: 'Discard changes and load the file from disk',
            collabEditing: '{user} is editing this file',
            largestDirectories: 'Analyze directory sizes',
            dragToMove: 'Drag to move',
            virtual: 'This item is virtual and does not exist on disk',
            back: 'Back {seconds} seconds',
            forward: 'Forward {seconds} seconds',
            play: 'Play',
            pause: 'Pause',
            mute: 'Mute',
            unmute: 'Unmute',
            playbackRate: 'Playback speed',
          },
          drawer: {
            revisions: {
              title: 'File History',
              noRevisions: 'No revisions found for this file.',
              restored: 'Revision restored into editor.',
              badge: {
                fullSnapshot: 'Full Snapshot',
              },
              tooltip: {
                restore: 'Restore this revision into the editor',
                viewDiff: 'View diff against current file',
                compareToPrevious: 'Compare to previous revision',
              },
              diff: {
                original: 'Revision',
                current: 'Current',
              },
            },
          },
          trash: {
            title: 'Trash',
            subtitle: 'Deleted files are kept for {retention} before they are removed permanently.',
            subtitleDisabled:
              'The trash is disabled for this server. Existing entries stay until they are restored or deleted.',
            table: {
              columns: {
                originalLocation: 'Original Location',
                deletedAt: 'Deleted',
              },
            },
            empty: {
              title: 'The trash is empty',
              description: 'Files you delete are moved here and can be restored until they expire.',
            },
            modal: {
              deleteEntries: {
                title: 'Delete Permanently',
                content: 'Are you sure you want to permanently delete {entries} from the trash? This cannot be undone.',
              },
              deleteEntry: {
                title: 'Delete Permanently',
                content:
                  'Are you sure you want to permanently delete **{name}** from the trash? This cannot be undone.',
              },
              emptyTrash: {
                title: 'Empty Trash',
                content: 'Are you sure you want to permanently delete everything in the trash? This cannot be undone.',
              },
              restoreTo: {
                title: 'Restore to Directory',
                destination: 'Destination Directory',
                restoredAs: 'This file will be restored as ',
              },
              restoreConflict: {
                title: 'Resolve Restore Conflicts',
                description: 'Something already exists where the following {files} would be restored.',
                confirm: 'Restore {files}',
              },
            },
            toast: {
              restored: '{entries} restored.',
              nothingRestored: 'Nothing could be restored.',
              restoreUndone: '{files} moved back to the trash.',
              restoreCouldNotBeUndone: 'Restore could not be undone.',
              deleted: '{entries} permanently deleted.',
              emptied: 'The trash has been emptied.',
            },
          },
          modal: {
            cancelAllOperations: {
              content: 'Are you sure you want to cancel all running file operations? Their progress will be lost.',
            },
            unsavedChanges: {
              title: 'Unsaved Changes',
              content:
                'You have unsaved changes in the file editor. Are you sure you want to leave this page? If you leave, your changes will be lost.',
            },
            collabConflictDiff: {
              title: 'File Changed on Disk',
            },
            revertToDisk: {
              title: 'Load Disk Version',
              content:
                'This will replace the editor contents with the file currently on disk. Unsaved changes will be lost.',
              contentMultiple:
                'This will replace the editor contents for all {participants} people in this session with the file currently on disk. Unsaved changes will be lost.',
            },
            draftRestore: {
              title: 'Restore Draft',
              content: 'A draft of this file was found in your browser. Would you like to restore it?',
              contentHashMismatch:
                'The file has been modified on the server since this draft was saved. Restoring the draft may overwrite those changes.',
            },
            extractFile: {
              title: 'Extract Archive',
              extractedTo: 'The contents of {file} will be extracted into ',
            },
            createArchive: {
              title: 'Create Archive',
              form: {
                format: 'Format',
              },
              createdAs: 'This archive will be created as ',
            },
            createDirectory: {
              title: 'Create Directory',
              createdAs: 'This directory will be created as ',
            },
            createSymlink: {
              title: 'Create Symlink',
              targetDescription: 'Relative to the directory the symlink is created in.',
              createdAs: 'This symlink will be created as ',
              pointsTo: 'It will point to ',
            },
            copyFile: {
              title: 'Copy File',
              createdAs: 'This file will be created as ',
              conflict: 'A file with that name already exists at the destination.',
            },
            copyConflict: {
              title: 'Resolve Copy Conflicts',
              description: 'The following {files} already exist at the destination.',
              source: 'Source',
              destination: 'Destination',
              skip: 'Skip',
              overwrite: 'Overwrite',
              rename: 'Rename',
              skipAll: 'Skip all',
              overwriteAll: 'Overwrite all',
              confirm: 'Copy {files}',
            },
            copyRemote: {
              title: 'Remote Copy Files',
              servers: 'Destination Servers',
              addFromGroup: 'Add servers from a group',
              browsingOn: 'Browsing {server}, the chosen path is used on every destination server.',
              noCreatePermission: 'You do not have permission to create files on {servers}.',
              createdAs: 'These files will be created on {servers} under ',
            },
            fileFingerprints: {
              title: 'File Fingerprint',
              form: {
                algorithm: 'Algorithm',
                fingerprint: 'Fingerprint',
              },
              button: {
                calculate: 'Calculate Fingerprint',
              },
            },
            deleteFile: {
              title: 'Delete File',
              singleFileWarning: 'You will not be able to recover the contents of **{file}** once deleted.',
              multipleFilesWarning: 'You will not be able to recover the contents of the following files once deleted.',
              trashTitle: 'Move to Trash',
              singleFileTrash: '**{file}** will be moved to the trash and can be restored for {retention}.',
              multipleFilesTrash: 'The following files will be moved to the trash and can be restored for {retention}.',
              permanent: 'Delete permanently instead of moving to the trash',
            },
            createFile: {
              title: 'Create File',
            },
            details: {
              title: 'File Details',
              path: 'Path',
              mode: 'Mode',
              logicalSize: 'Logical Size',
              physicalSize: 'Physical Size',
              mimeType: 'MIME Type',
              lastModifiedAt: 'Last Modified At',
              createdAt: 'Created At',
            },
            filePermissions: {
              title: 'File Permissions',
              form: {
                recursive: 'Apply changes recursively to all files and subdirectories within this directory',
              },
              symbolic: 'Symbolic:',
              octal: 'Octal:',
              owner: 'Owner',
              group: 'Group',
              other: 'Other',
              breakdown: 'Permission Breakdown',
              readPermission: 'Read permission (4)',
              writePermission: 'Write permission (2)',
              executePermission: 'Execute permission (1)',
            },
            renameFile: {
              title: 'Rename File',
            },
            massRename: {
              title: 'Rename Files',
              find: 'Find',
              findPlaceholder: 'Text to find',
              replacePlaceholder: 'Replacement text',
              scope: 'Apply to',
              scopeName: 'Name',
              scopeExtension: 'Extension',
              scopeFull: 'Full name',
              section: {
                matchOptions: 'Match options',
                affixes: 'Prefix & suffix',
                caseConversion: 'Case conversion',
                numbering: 'Numbering',
              },
              affix: {
                prefix: 'Prefix',
                suffix: 'Suffix',
                help: 'Both may include {token} for the number; a suffix appends a count to every name.',
              },
              option: {
                regex: 'Use regular expression',
                regexDescription: 'Treat the find text as a regex; reference groups with $1, $2 in the replacement.',
                caseSensitive: 'Case sensitive',
                allOccurrences: 'Replace all occurrences',
              },
              case: {
                label: 'Convert case',
                none: 'No change',
                lower: 'lowercase',
                upper: 'UPPERCASE',
                title: 'Title Case',
                capitalize: 'Capitalize',
              },
              numbering: {
                enable: 'Enable numbering',
                help: 'Insert {token} in the find, replace, prefix, or suffix text where the number should appear.',
                start: 'Start at',
                step: 'Step',
                padding: 'Minimum digits',
              },
              preview: {
                title: 'Preview',
                original: 'Original',
                unchanged: 'Unchanged',
                conflict: 'Name already in use',
                duplicate: 'Duplicate target',
                invalid: 'Invalid name',
                invalidRegex: 'Invalid regular expression',
                empty: 'No files selected.',
              },
              summary: '{changed} of {total} will be renamed',
              conflictWarning: 'Resolve the highlighted name conflicts before renaming.',
            },
            largestDirectories: {
              title: 'Largest Directories',
              empty: 'No directories found.',
              files: 'Files in this folder',
              smallerFolders: '{count} smaller folders',
              inaccessible: 'Inaccessible',
              openFolder: 'Open folder',
              noSubdirectories: 'This folder uses {size} and has no large subdirectories of its own.',
            },
            searchFiles: {
              title: 'Search Files',
              placeholder: 'Search for files...',
              advancedFilters: 'Advanced Filters',
              pathPatterns: 'Path Patterns',
              include: 'Include',
              includePlaceholder: 'e.g., *.js, src/**',
              exclude: 'Exclude',
              excludePlaceholder: 'e.g., node_modules/**',
              fileContent: 'File Content',
              searchText: 'Search text',
              contentPlaceholder: 'Text to find in files',
              maxFileSize: 'Max file size',
              includeOversized: 'Include oversized files',
              includeOversizedDescription: 'Includes files that match other filters but are too large to search.',
              fileSize: 'File Size',
              minimum: 'Minimum',
              maximum: 'Maximum',
            },
            pullFile: {
              title: 'Pull File',
              form: {
                fileUrl: 'File URL',
                query: 'Query',
              },
              createdAs: 'This file will be created as ',
              pull: 'Pull',
            },
            sftpDetails: {
              title: 'SFTP Details',
              launch: 'Launch',
            },
            incompleteUploads: {
              title: 'Incomplete Uploads',
              content:
                'The following {files} never finished uploading. A partial upload stays on disk but is not usable until it completes.',
              hint: 'Resume it from the uploads panel if you started it, or delete the partial file if you no longer need it.',
              empty: 'Every upload to this server has finished.',
            },
          },
        },
        databases: {
          title: 'Databases',
          subtitle: '{current} of {max} maximum databases created.',
          empty: {
            title: 'No Databases',
            description:
              'This server has no database to store data in. Create one to get an address, a user and a password to connect with.',
            descriptionReadOnly: 'This server has no database to store data in.',
            descriptionUnavailable:
              'This server has no database to store data in. No database host has been made available to it, so none can be created yet.',
          },
          tooltip: {
            limitReached: 'This server is limited to {max} databases.',
          },
          table: {
            columns: {
              locked: 'Locked?',
            },
          },
          button: {
            rotatePassword: 'Rotate Password',
            createFirstDatabase: 'Create Database',
          },
          form: {
            databaseName: 'Database Name',
          },
          explorer: {
            button: {
              open: 'Explore Data',
              run: 'Run',
              previous: 'Previous',
              next: 'Next',
              hideTables: 'Hide Tables',
              showTables: 'Show Tables',
              save: 'Save {changes}',
              newRow: 'New Row',
              deleteRows: 'Delete {rows}',
              newTable: 'New Table',
              addColumn: 'Add Column',
              rename: 'Rename',
              renameTable: 'Rename Table',
              deleteTable: 'Delete Table',
            },
            form: {
              tableName: 'Table Name',
              columnsList: 'Columns',
              columnName: 'Column Name',
              nullable: 'Nullable',
              primaryKey: 'Primary Key',
              autoIncrement: 'Auto Increment',
            },
            unsupported: {
              title: 'Not Supported',
              content: 'MongoDB databases cannot be explored from the panel.',
              instanceContent: 'MongoDB and Redis database instances cannot be explored from the panel.',
            },
            notFound: 'This database does not exist on the instance.',
            tabs: {
              rows: 'Rows',
              structure: 'Structure',
              query: 'Query',
            },
            modal: {
              deleteRows: {
                title: 'Confirm Row Deletion',
                content: 'Are you sure you want to delete {rows} from **{table}**? This cannot be undone.',
              },
              createTable: {
                title: 'Create Table',
                toast: {
                  created: 'Table {table} has been created.',
                },
              },
              createColumn: {
                title: 'Add Column',
                form: {
                  nullableHint: 'Adding a non-nullable column to a table that already has rows will fail.',
                },
                toast: {
                  created: 'Column {column} has been added.',
                },
              },
              renameTable: {
                title: 'Rename Table',
                toast: {
                  renamed: 'Table {table} has been renamed.',
                },
              },
              deleteTable: {
                title: 'Confirm Table Deletion',
                content:
                  'Are you sure you want to delete **{table}**? This permanently destroys all of its rows and cannot be undone.',
                toast: {
                  deleted: 'Table {table} has been deleted.',
                },
              },
              renameColumn: {
                title: 'Rename Column',
                toast: {
                  renamed: 'Column {column} has been renamed.',
                },
              },
              deleteColumn: {
                title: 'Confirm Column Deletion',
                content:
                  'Are you sure you want to delete **{column}** from **{table}**? Its data is permanently destroyed and cannot be recovered.',
                toast: {
                  deleted: 'Column {column} has been deleted.',
                },
              },
            },
            schema: {
              title: 'Tables',
              empty: 'This database has no tables yet.',
              noMatches: 'No tables match your search.',
              noMatchesTruncated:
                'No tables match your search. Only the first {tables} tables were loaded, so the rest cannot be searched.',
              truncated: 'This database has too many tables to load. Only the first {tables} are shown.',
              tableBeyondLimit: 'This table is outside the first {tables} tables, which is all this database can load.',
              rowEstimate: '~{rows}',
              badge: {
                view: 'View',
              },
            },
            rows: {
              noTable: 'Select a table to browse its rows.',
              range: 'Showing rows {start} to {end}.',
              saved: 'Applied changes to {rows}.',
              insert: {
                default: 'Database default',
              },
            },
            filter: {
              add: 'Filter',
              column: 'Column',
              operator: 'Operator',
              value: 'Value',
              apply: 'Apply',
            },
            enum: {
              filterOperator: {
                eq: 'equals',
                ne: 'does not equal',
                lt: 'less than',
                lte: 'less than or equal',
                gt: 'greater than',
                gte: 'greater than or equal',
                contains: 'contains',
                startsWith: 'starts with',
                endsWith: 'ends with',
                isNull: 'is null',
                notNull: 'is not null',
              },
            },
            table: {
              columns: {
                nullable: 'Nullable',
                key: 'Key',
                default: 'Default',
                attributes: 'Attributes',
              },
            },
            badge: {
              primaryKey: 'Primary',
              autoIncrement: 'auto_increment',
              generated: 'Generated',
              binary: 'Binary',
            },
            query: {
              placeholder: 'Run a statement to see its results here.',
              statement: 'Statement {index}',
              form: {
                rowLimit: 'Row Limit',
                readOnlyDescription: 'Rejects statements that change data or structure.',
              },
            },
            result: {
              rowsAffected: '{rows} affected.',
              truncated:
                'This result set was truncated. Narrow the statement or lower the row limit to see everything.',
            },
            cell: {
              setNull: 'Set to NULL',
              picker: 'Pick a value',
              null: 'NULL',
              true: 'TRUE',
              false: 'FALSE',
              empty: 'empty',
              truncated: 'This value was too large to load in full and cannot be edited.',
              editorHint: '{enter} applies the value, {shiftEnter} inserts a new line.',
            },
          },
          instance: {
            title: 'Managed Databases',
            updateAvailable: 'Update Available',
            empty: {
              title: 'No Managed Databases',
              description:
                'This server is not running a database of its own. Create a managed database to get one with its own resources, users and backups.',
              descriptionReadOnly: 'This server is not running a database of its own.',
              descriptionUnavailable:
                'This server is not running a database of its own. No templates have been made available to it, so none can be created yet.',
            },
            button: {
              applyUpdate: 'Apply Update',
              createFirstInstance: 'Create Managed Database',
            },
            tooltip: {
              limitReached: 'This server is limited to {max} managed databases.',
            },
            view: {
              tabs: {
                databases: 'Databases',
                users: 'Users',
                backups: 'Backups',
                logs: 'Logs',
              },
              stats: {
                connecting: 'Connecting...',
                offline: 'Instance is offline',
              },
              connectionLost: 'Lost connection to the database instance.',
            },
            databases: {
              title: 'Databases',
              subtitle: '{current} of {max} maximum databases created.',
              tooltip: {
                offline: 'The instance must be running to create databases.',
                noUser: 'This database has no user attached yet. Create a user to access it.',
                limitReached: 'This instance is limited to {max} databases.',
              },
              button: {
                remoteImport: 'Import from Remote',
              },
              modal: {
                createDatabase: {
                  title: 'Create Database',
                  content: 'Creates a new database inside this managed database instance.',
                  form: {
                    createUser: 'Create a user for this database',
                    createUserHint:
                      'Creates a user named after the database, grants it access and shows its credentials once the database is created.',
                  },
                },
                deleteDatabase: {
                  title: 'Confirm Database Deletion',
                  content:
                    'Are you sure you want to delete the database for user **{username}**? This permanently deletes the database and all data within it.',
                },
                exportDatabase: {
                  title: 'Export Database',
                  content: 'Download a dump of this database. Large databases may take a while to prepare.',
                },
                importDatabase: {
                  title: 'Import Database',
                  content: 'Upload a dump to import into this database. Large imports may take a while to complete.',
                  form: {
                    file: 'Dump File',
                    sourceDb: 'Source Database',
                    sourceDbDescription: 'The name this database had when the dump was taken.',
                    wipe: 'Wipe existing data before importing',
                  },
                },
                remoteImportDatabase: {
                  title: 'Import Database from Remote',
                  content:
                    'Dumps another database server and imports the result into **{database}**. The connection string is only used to take the dump, it is never stored.',
                  form: {
                    url: 'Connection String',
                    urlDescription: 'Private and link-local addresses may be blocked by the database agent.',
                    sourceDb: 'Source Database',
                    sourceDbDescription: 'Overrides the database named in the connection string.',
                  },
                },
                recreateDatabase: {
                  title: 'Confirm Database Recreation',
                  content:
                    'Recreating a database will permanently delete all data in the **{name}** database and create a new empty one with the same name and user access.',
                },
              },
              table: {
                columns: {
                  database: 'Database',
                },
              },
              toast: {
                created: 'Database created.',
                deleted: 'Database deleted.',
                imported: 'Database import completed.',
                remoteImportStarted: 'Remote import started.',
                passwordRotated: 'Password has been rotated.',
                recreated: 'Database recreated.',
              },
            },
            users: {
              title: 'Users',
              subtitle: '{current} of {max} maximum users created.',
              button: {
                permissions: 'Permissions',
              },
              tooltip: {
                offline: 'The instance must be running to create users.',
                limitReached: 'This instance is limited to {max} users.',
              },
              enum: {
                permission: {
                  none: 'No Access',
                  readOnly: 'Read Only',
                  readWrite: 'Read & Write',
                },
              },
              form: {
                databases: 'Database Access',
                noDatabases: 'This instance has no databases yet.',
              },
              table: {
                columns: {
                  databases: 'Databases',
                },
              },
              modal: {
                createUser: {
                  title: 'Create User',
                  content:
                    'Creates a new user inside this managed database instance. The credentials will be shown in the table afterwards.',
                },
                permissions: {
                  title: 'Database Permissions',
                  content: 'Controls which databases **{username}** can access, and what it may do in them.',
                },
                deleteUser: {
                  title: 'Confirm User Deletion',
                  content: 'Are you sure you want to delete the user **{username}**? This cannot be undone.',
                },
              },
              toast: {
                created: 'User created.',
                deleted: 'User deleted.',
                permissionsUpdated: 'User permissions updated.',
              },
            },
            power: {
              toast: {
                start: 'Managed database is starting.',
                stop: 'Managed database is stopping.',
                restart: 'Managed database is restarting.',
                kill: 'Managed database has been killed.',
              },
              modal: {
                forceKillBulk: {
                  title: 'Forcibly Kill Databases',
                  content: 'Forcibly killing **{databaseInstances}** can lead to data corruption.',
                },
                forceKill: {
                  title: 'Forcibly Kill Database',
                  content: 'Forcibly killing a database can lead to data corruption.',
                },
              },
            },
            message: {
              databaseMarkedAs: 'Database marked as {state}...',
              pulling: 'Pulling',
              extracting: 'Extracting',
            },
            operations: {
              remoteImport: 'Importing {database} from {source}',
              cancelAllOperations: 'Cancel All Operations',
            },
            toast: {
              operationCancelled: 'Operation cancelled',
              allOperationsCancelled: 'All operations have been cancelled.',
              operations: {
                remoteImport: {
                  completed: 'Imported `{database}` from `{source}` in {time}.',
                  failed: 'Failed to import `{database}` from `{source}`:\n{error}',
                  aborted: 'Import of `{database}` from `{source}` was cancelled.',
                },
              },
            },
            backups: {
              title: 'Backups',
              subtitle: '{current} of {max} maximum backups created on this server, shared with server backups.',
              badge: {
                restoring: 'Restoring backup',
              },
              notification: {
                restoring: 'A backup is currently being restored into this managed database. Please wait...',
              },
              tooltip: {
                limitReached: 'This server is limited to {max} backups, shared between server and database backups.',
                offline: 'The managed database must be running to take a backup.',
                restoring: 'A backup is currently being restored into this managed database.',
              },
              toast: {
                restoring: 'Restoring backup into the managed database...',
                restoreCompleted: 'Managed database backup restore completed successfully.',
                restoreFailed: 'Managed database backup restore failed.',
              },
              toggle: {
                allEngineBackups: 'All {engine} backups on this server',
              },
              modal: {
                restoreBackup: {
                  title: 'Restore Database Backup',
                  content:
                    'This will import **{backup}** into **{name}**. Existing tables and collections carried by the dump are replaced, and power actions are blocked until the restore finishes.',
                  targetInstance: 'Target Managed Database',
                },
              },
            },
            modal: {
              createDatabaseInstance: {
                title: 'Create Managed Database',
                toast: {
                  created: 'Managed database created.',
                },
                form: {
                  template: 'Template',
                  noTemplatesFound: 'No templates available',
                },
              },
              editDatabaseInstance: {
                title: 'Edit Managed Database',
                toast: {
                  updated: 'Managed database updated.',
                },
              },
              applyDatabaseInstanceUpdate: {
                title: 'Apply Template Update',
                content:
                  'This will update **{name}** to the latest template configuration. The database will be restarted to apply the new configuration.',
                toast: {
                  applied: 'Template update applied.',
                },
              },
              deleteDatabaseInstances: {
                title: 'Confirm Managed Database Deletion',
                content:
                  'Deleting a managed database is a permanent action, it cannot be undone. This will permanently delete **{databaseInstances}** and all data within them.',
                alert: {
                  skipped: '{databaseInstances} will be skipped. Locked managed databases cannot be deleted.',
                },
              },
              deleteDatabaseInstance: {
                title: 'Confirm Managed Database Deletion',
                content:
                  'Deleting a managed database is a permanent action, it cannot be undone. This will permanently delete the **{name}** database and remove all associated data.',
                toast: {
                  deleted: 'Managed database deleted.',
                },
              },
              credentials: {
                title: 'Database Credentials',
                form: {
                  database: 'Database',
                  databaseHint: 'The database the connection string below points at.',
                  jdbcConnectionString: 'JDBC Connection String',
                },
              },
              exportInstance: {
                title: 'Export Instance',
                content:
                  'Download a dump of this managed database instance. Large instances may take a while to prepare.',
              },
              importInstance: {
                title: 'Import Instance',
                content:
                  'Upload a dump to import into this managed database instance. Large imports may take a while to complete.',
                form: {
                  wipe: 'Wipe all existing data before importing',
                },
              },
              cancelAllOperations: {
                content:
                  'Are you sure you want to cancel all running database operations? Their progress will be lost.',
              },
            },
          },
          modal: {
            createDatabase: {
              title: 'Create Database',
              toast: {
                created: 'Database created.',
              },
              form: {
                noHostsFound: 'No hosts found',
                hostInMaintenance: 'Under Maintenance',
              },
            },
            editDatabase: {
              title: 'Edit Database',
              toast: {
                updated: 'Database updated.',
              },
            },
            databaseDetails: {
              title: 'Database connection details',
              toast: {
                passwordRotated: 'Password has been rotated.',
              },
              form: {
                jdbcConnectionString: 'JDBC Connection String',
              },
            },
            recreateDatabase: {
              title: 'Confirm Database Recreation',
              content:
                'Recreating a database will permanently delete all data in the **{name}** database and create a new one with the same connection details.',
              toast: {
                recreated: 'Database recreated.',
              },
            },
            deleteDatabases: {
              title: 'Confirm Database Deletion',
              content:
                'Deleting a database is a permanent action, it cannot be undone. This will permanently delete **{databases}** and remove all associated data.',
              alert: {
                skipped: '{databases} will be skipped. Locked databases cannot be deleted.',
              },
            },
            deleteDatabase: {
              title: 'Confirm Database Deletion',
              content:
                'Deleting a database is a permanent action, it cannot be undone. This will permanently delete the **{name}** database and remove all associated data.',
              toast: {
                deleted: 'Database deleted.',
              },
            },
          },
        },
        schedules: {
          title: 'Schedules',
          subtitle: '{current} of {max} maximum schedules created.',
          dropzone: {
            title: 'Drop some files here to import them as Schedules',
            subtitle: 'Release to start importing',
          },
          empty: {
            title: 'No Schedules',
            description:
              'Nothing runs on this server automatically. Add a schedule to run commands, backups and more on a timer or in reaction to an event.',
            descriptionReadOnly: 'Nothing runs on this server automatically.',
          },
          tooltip: {
            limitReached: 'This server is limited to {max} schedules.',
          },
          table: {
            columns: {
              lastRun: 'Last Run',
              lastFailure: 'Last Failure',
            },
          },
          button: {
            runNow: 'Run Now',
            runNowWithConditions: 'Run now (check conditions first)',
            runNowIgnoreConditions: 'Run now (ignore conditions)',
            addTrigger: 'Add Trigger',
            addCondition: 'Add Condition',
            addStep: 'Add Step',
            addElseIf: 'Add Else If',
            addElse: 'Add Else',
            createFirstStep: 'Create First Step',
            addOutput: 'Add Output',
            addFile: 'Add File',
            addHeader: 'Add Header',
            viewCalendar: 'View Calendar',
            createFirstSchedule: 'Create Schedule',
          },
          toast: {
            imported: 'Schedule imported.',
            created: 'Schedule created.',
            updated: 'Schedule updated.',
            duplicated: 'Schedule duplicated.',
            deleted: 'Schedule deleted.',
            triggered: 'Schedule triggered.',
            exported: 'Schedule exported.',
            parseError: 'Failed to parse schedule: {error}',
            step: {
              created: 'Schedule step created.',
              updated: 'Schedule step updated.',
              duplicated: 'Schedule step duplicated.',
              deleted: 'Schedule step deleted.',
            },
          },
          enum: {
            scheduleConditionType: {
              none: 'None',
              and: 'AND (All must be true)',
              or: 'OR (Any must be true)',
              not: 'NOT (Must not be true)',
              serverState: 'Server State',
              resourceUsage: 'Resource Usage',
              fileExists: 'File Exists',
              variableExists: 'Variable Exists',
              variableContains: 'Variable Contains',
              variableEquals: 'Variable Equals',
              variableStartsWith: 'Variable Starts With',
              variableEndsWith: 'Variable Ends With',
            },
            scheduleResourceMetric: {
              cpu: 'CPU Usage',
            },
            scheduleComparator: {
              smallerThan: 'Smaller than',
              smallerThanOrEqual: 'Smaller than or equal to',
              equal: 'Equal to',
              greaterThanOrEqual: 'Greater than or equal to',
              greaterThan: 'Greater than',
            },
          },
          modal: {
            createSchedule: {
              title: 'Create Schedule',
            },
            updateSchedule: {
              title: 'Update Schedule',
            },
            duplicateSchedule: {
              title: 'Duplicate Schedule',
            },
            calendar: {
              title: 'Upcoming Runs Calendar',
              truncatedWarning: 'Some upcoming runs have been left out to keep the calendar responsive.',
            },
            deleteSchedules: {
              title: 'Confirm Schedule Deletion',
              content: 'Are you sure you want to delete **{schedules}** from this server?',
            },
            deleteSchedule: {
              title: 'Confirm Schedule Deletion',
              content: 'Are you sure you want to delete **{name}** from this server?',
            },
            createStep: {
              title: 'Create Schedule Step',
            },
            editStep: {
              title: 'Edit Schedule Step',
            },
            deleteStep: {
              title: 'Confirm Schedule Step Deletion',
              content: 'Are you sure you want to delete this "{step}" step?',
            },
            unsavedChanges: {
              title: 'Unsaved Changes',
              content:
                'You have unsaved changes to your schedule conditions. Are you sure you want to leave this page? If you leave, your changes will be lost.',
            },
          },
          view: {
            empty: {
              triggers: {
                title: 'No Triggers',
                description:
                  'This schedule never starts on its own and only runs when started by hand. Edit it to add a trigger.',
                descriptionReadOnly: 'This schedule never starts on its own and only runs when started by hand.',
              },
            },
            badge: {
              running: 'Running',
            },
            tooltip: {
              cannotRun: 'Cannot run a disabled schedule',
            },
            tabs: {
              actions: 'Actions',
              conditions: 'Conditions',
              triggers: 'Triggers',
            },
            sections: {
              actions: 'Schedule Actions',
              preConditions: 'Schedule Pre-Conditions',
              triggers: 'Schedule Triggers',
            },
          },
          step: {
            aria: {
              reorder: 'Reorder {step} step',
              expand: 'Show {step} details',
              collapse: 'Hide {step} details',
              actions: '{step} step actions',
            },
          },
          form: {
            scheduleName: 'Schedule Name',
            triggersList: 'Triggers',
            triggerNumber: 'Trigger {number}',
            actionType: 'Action Type',
            conditionType: 'Condition Type',
            serverState: 'Server State',
            comparator: 'Comparator',
            rootPath: 'Root Path',
            outputInto: 'Output into',
            ignoreFailure: 'Ignore Failure',
            runInForeground: 'Run in Foreground',
            sourceDatabaseInstance: 'Only Consider Backups From',
            sourceDatabaseInstanceDescription:
              'Only pick database backups that were taken from this managed database. Leave empty to consider backups from any managed database on this server.',
            sourceDatabaseInstanceAny: 'Any managed database',
          },
          condition: {
            variable: 'Variable',
            equals: 'Equals',
            contains: 'Contains',
            startsWith: 'Starts With',
            endsWith: 'Ends With',
            metric: 'Metric',
            allMustBeTrue: 'All conditions must be true:',
            anyMustBeTrue: 'Any condition must be true:',
            mustNotBeTrue: 'Condition must not be true:',
            renderer: {
              none: 'No condition - this always matches.',
              empty: 'No conditions added yet.',
              serverState: 'Server state is {state}',
              uptime: 'Uptime {comparator} {value}',
              resourceUsage: '{metric} {comparator} {value}',
              fileExists: 'File {file} exists',
              variableExists: 'Variable {variable} is set',
              equals: 'Variable {variable} equals {value}',
              contains: 'Variable {variable} contains {value}',
              startsWith: 'Variable {variable} starts with {value}',
              endsWith: 'Variable {variable} ends with {value}',
            },
          },
          preCondition: {
            valueSeconds: 'Value (seconds)',
            valuePercent: 'Value (%)',
            value: 'Value',
          },
          triggers: {
            cron: {
              title: 'Time Interval (Cron)',
              form: {
                cronSchedule: 'Cron Schedule',
                frequency: 'Runs',
                intervalMinutes: 'Every (minutes)',
                intervalHours: 'Every (hours)',
                time: 'At',
                weekday: 'On',
                dayOfMonth: 'On day',
                advanced: 'Edit as cron expression',
              },
              frequency: {
                everyMinutes: 'Every few minutes',
                everyHours: 'Every few hours',
                daily: 'Daily',
                weekly: 'Weekly',
                monthly: 'Monthly',
              },
              timezoneHint: 'Times use the server timezone ({timezone}).',
              card: {
                content: 'On Cron Interval {schedule}, Next run is {timestamp} - Last run was {lastTimestamp}.',
              },
              invalidCron: 'Invalid cron expression',
            },
            powerAction: {
              title: 'Power Action',
              card: {
                content: 'When Power Action `{action}` is requested.',
              },
            },
            serverState: {
              title: 'Server State',
              card: {
                content: 'When Server State `{state}` is reached.',
              },
            },
            backupStatus: {
              title: 'Backup Status',
              form: {
                backupStatus: 'Backup Status',
              },
              card: {
                content: 'When Backup reaches Status `{status}`.',
              },
            },
            databaseBackupStatus: {
              title: 'Database Backup Status',
              form: {
                backupStatus: 'Backup Status',
              },
              card: {
                content: 'When Database Backup reaches Status `{status}`.',
              },
            },
            scheduleCompletion: {
              title: 'Schedule Completion',
              form: {
                schedule: 'Schedule',
                completionStatus: 'Completion Status',
              },
              card: {
                content: 'When Schedule `{schedule}` completes with Status `{status}`.',
              },
            },
            resourceUsage: {
              title: 'Resource Usage',
              form: {
                forSeconds: 'For (seconds)',
              },
              card: {
                content: 'When {metric} is {comparator} `{value}`.',
              },
            },
            consoleLine: {
              title: 'Console Line',
              card: {
                content: 'When Console Output reaches line that contains `{contains}`',
              },
            },
            crash: {
              title: 'Crash',
              card: {
                content: 'When Server crashes.',
              },
            },
          },
          renderer: {
            noActionSelected: 'Select an action type to configure',
            noActionDetails: 'Action details not available',
            ignoreFailure: 'Ignore Failure: {value}',
            foreground: 'Foreground: {value}',
            sourceDatabaseInstance: 'Only From Managed Database: {uuid}',
            sourceDatabaseInstanceAny: 'Only From Managed Database: Any',
            backupSelector: {
              compact: 'Backup {backup}',
              compactLatest: 'The latest backup',
              compactOldest: 'The oldest backup',
            },
          },
          steps: {
            tooltip: {
              limitReached: 'This schedule is limited to {max} steps.',
            },
            empty: {
              descriptionReadOnly: 'This schedule does nothing when it runs.',
              title: 'No Steps Configured',
              description: "This schedule doesn't have any steps yet. Add some actions to get started.",
            },
            warning: {
              unclosedIf: 'An "If" block is missing its "End If". All remaining steps run as part of the block.',
              orphanBranch: 'There is an "Else", "Else If" or "End If" step without a matching "If" before it.',
              variable: {
                never: 'The variable "{variable}" is never set by this schedule, so it will not resolve.',
                unavailable: 'The variable "{variable}" is not set by a trigger or an earlier step at this point.',
                conditional:
                  'The variable "{variable}" is only set on some runs, for example inside another branch, by one of several triggers or by a step that may fail.',
              },
            },
            groups: {
              server: 'Server',
              backups: 'Backups',
              files: 'Files',
              startup: 'Startup Settings',
              advanced: 'Advanced Logic',
            },
            sleep: {
              title: 'Sleep',
              description: 'Wait for a set amount of time before continuing with the next action.',
              form: {
                duration: 'Duration (milliseconds)',
              },
              renderer: {
                compact: 'Sleep for {duration}',
              },
            },
            ensure: {
              title: 'Ensure',
              description: 'Stop the schedule here unless a condition is true.',
              renderer: {
                compact: 'Ensure a condition matches',
              },
            },
            if: {
              title: 'If',
              description:
                'Run the following steps only when a condition is true, until Else/End If. A matching End If is added automatically.',
              renderer: {
                compact: 'If a condition matches',
              },
            },
            elseIf: {
              title: 'Else If',
              description: 'Run the following steps when no earlier branch ran and a condition is true.',
              renderer: {
                compact: 'Else if a condition matches',
              },
            },
            else: {
              title: 'Else',
              description: 'Run the following steps when no earlier branch of the If block ran.',
              renderer: {
                compact: 'Otherwise',
              },
            },
            endIf: {
              title: 'End If',
              description: 'Close the current If block.',
              renderer: {
                compact: 'End of the If block',
              },
            },
            exit: {
              title: 'Exit',
              description: 'Stop the schedule here, marking the run as successful or failed.',
              form: {
                successful: 'Mark run as successful',
              },
              renderer: {
                compact: 'Exit the schedule ({successful})',
              },
            },
            waitForState: {
              title: 'Wait for Server State',
              description: 'Wait until the server reaches a power state.',
              form: {
                timeout: 'Timeout (milliseconds)',
              },
              renderer: {
                compact: 'Wait {timeout} for server to be {state}',
              },
            },
            format: {
              title: 'Format',
              description: 'Build a text value from variables and store it in a variable.',
              form: {
                formatString: 'Format String',
                formatStringDescription:
                  'The format string. Variables can be included by wrapping them inside {wrapper}.',
              },
              renderer: {
                compact: 'Format a string into {outputInto}',
              },
            },
            matchRegex: {
              title: 'Match Regex',
              description: 'Extract parts of a text value using a regular expression.',
              form: {
                input: 'Input',
                regex: 'Regex',
                outputs: 'Outputs',
                outputNumber: 'Output {number}',
              },
              renderer: {
                compact: 'Match {input} with regex {regex}',
              },
            },
            waitForConsoleLine: {
              title: 'Wait for Console Line',
              description: 'Wait until the server console outputs a matching line.',
              form: {
                timeout: 'Timeout (milliseconds)',
              },
              renderer: {
                compact: 'Wait {timeout} for console line containing {contains}',
                detail: {
                  lineContains: 'Line must contain: {contains}',
                  caseInsensitive: 'Case insensitive: {value}',
                  timeout: 'Timeout: {timeout}',
                },
              },
            },
            sendCommand: {
              title: 'Send Command',
              description: 'Send a command to the server console.',
              renderer: {
                compact: 'Run {command}',
                detail: {
                  command: 'Command: {command}',
                },
              },
            },
            sendPower: {
              title: 'Send Power Signal',
              description: 'Start, restart, stop or kill the server.',
              renderer: {
                compact: 'Do {action}',
                detail: {
                  powerAction: 'Power Action: {action}',
                },
              },
            },
            createBackup: {
              title: 'Create Backup',
              description: 'Create a backup of the server files.',
              form: {
                backupName: 'Backup Name',
                outputInto: 'Output Backup UUID Into',
              },
              renderer: {
                compact: 'Create {name}',
                compactAuto: 'Create a backup with an auto-generated name',
                detail: {
                  backupName: 'Backup Name: {name}',
                  backupNameAuto: 'Backup Name: Auto-generated',
                  outputInto: 'Backup UUID into: {variable}',
                  ignoredFiles: 'Ignored Files: {files}',
                  backupGroup: 'Backup Group: {uuid}',
                },
              },
            },
            createDatabaseBackup: {
              title: 'Create Database Backup',
              description: 'Create a backup of a managed database.',
              form: {
                databaseInstance: 'Managed Database',
              },
              renderer: {
                compact: 'Create database backup {name}',
                compactAuto: 'Create a database backup with an auto-generated name',
                detail: {
                  databaseInstance: 'Managed Database: {uuid}',
                },
              },
            },
            restoreBackup: {
              title: 'Restore Backup',
              description: 'Stop the server and restore a backup of the server files.',
              form: {
                backupSelector: 'Backup to Restore',
                selector: {
                  latest: 'Latest Backup',
                  oldest: 'Oldest Backup',
                  uuid: 'Specific Backup (UUID)',
                  name: 'By Name',
                  oldestFirst: 'Match the oldest backup instead of the newest',
                },
                backupUuid: 'Backup UUID',
                backupName: 'Backup Name',
                truncateDirectory: 'Delete all files before restore',
                restoreStartup: 'Restore startup settings',
                warning:
                  'Restoring stops the server and overwrites its files. The schedule waits until the restore has finished before continuing. Avoid combining this step with power or server state triggers that could re-trigger the schedule.',
              },
              renderer: {
                detail: {
                  backupLatest: 'Backup: Latest successful backup',
                  backupOldest: 'Backup: Oldest successful backup',
                  backupUuid: 'Backup UUID: {uuid}',
                  backupName: 'Backup Name: {name}',
                  truncateDirectory: 'Delete all files first: {value}',
                  restoreStartup: 'Restore startup settings: {value}',
                },
              },
            },
            deleteBackup: {
              title: 'Delete Backup',
              description: 'Delete a backup selected by the backup selector.',
              form: {
                backupSelector: 'Backup to Delete',
                warning:
                  'This permanently deletes the selected backup, including its files on the node. If the selected backup is locked, the step fails.',
              },
            },
            moveBackup: {
              title: 'Move Backup',
              description: 'Move a backup selected by the backup selector into a backup group.',
              form: {
                backupSelector: 'Backup to Move',
                targetGroup: 'Target Backup Group',
              },
              renderer: {
                detail: {
                  targetGroup: 'Target Group: {uuid}',
                  targetGroupNone: 'Target Group: None (ungrouped)',
                },
              },
            },
            restoreDatabaseBackup: {
              title: 'Restore Database Backup',
              description: 'Restore a database backup into a managed database.',
              form: {
                backupSelector: 'Database Backup to Restore',
                targetDatabaseInstance: 'Restore Into',
                targetDatabaseInstanceDescription:
                  'The managed database the backup is imported into. Leave empty to restore into the database the backup was taken from.',
                targetDatabaseInstanceSource: 'The database the backup was taken from',
                warning:
                  'Restoring overwrites the contents of the target database. The schedule does not wait for the import to finish, so later steps can run while it is still in progress. If the database the backup was taken from has been deleted, the step fails unless you pick a target here.',
              },
              renderer: {
                detail: {
                  targetDatabaseInstance: 'Restore Into: {uuid}',
                  targetDatabaseInstanceSource: 'Restore Into: The database the backup was taken from',
                },
              },
            },
            deleteDatabaseBackup: {
              title: 'Delete Database Backup',
              description: 'Delete a database backup selected by the backup selector.',
              form: {
                backupSelector: 'Database Backup to Delete',
                warning:
                  'This permanently deletes the selected database backup, including its dump on the node. Only database backups are considered, never file backups. If the selected backup is locked, the step fails.',
              },
            },
            moveDatabaseBackup: {
              title: 'Move Database Backup',
              description: 'Move a database backup selected by the backup selector into a backup group.',
              form: {
                backupSelector: 'Database Backup to Move',
              },
            },
            createDirectory: {
              title: 'Create Directory',
              description: 'Create a new folder in the server files.',
              renderer: {
                compact: 'Create {name} in {root}',
                detail: {
                  directory: 'Directory: {name}',
                  root: 'Root: {root}',
                },
              },
            },
            writeFile: {
              title: 'Write File',
              description: 'Write or append text to a file.',
              form: {
                appendToFile: 'Append to File',
              },
              renderer: {
                compact: 'Write to {file}',
                detail: {
                  file: 'File: {file}',
                  append: 'Append: {value}',
                },
              },
            },
            copyFile: {
              title: 'Copy File',
              description: 'Copy a file to a new location.',
              form: {
                sourceFile: 'Source File',
              },
              renderer: {
                compact: 'Copy {file} to {destination}',
                detail: {
                  from: 'From: {file}',
                  to: 'To: {destination}',
                },
              },
            },
            deleteFiles: {
              title: 'Delete Files',
              description: 'Delete files or folders.',
              form: {
                filesToDelete: 'Files to Delete',
                trash: 'Move to Trash',
                trashDescription:
                  'Move the files to the trash instead of deleting them permanently. Needs the trash to be enabled for this server.',
              },
              renderer: {
                compact: 'Delete {files}',
                compactTrash: 'Move {files} to the trash',
                detail: {
                  root: 'Root: {root}',
                  files: 'Files: {files}',
                  trash: 'Move to Trash: {value}',
                },
              },
            },
            renameFiles: {
              title: 'Rename Files',
              description: 'Rename or move files.',
              form: {
                files: 'Files',
                from: 'from',
                to: 'to',
              },
              renderer: {
                compact: 'Rename {files}',
                detail: {
                  root: 'Root: {root}',
                  files: 'Files: {files}',
                },
              },
            },
            compressFiles: {
              title: 'Compress Files',
              description: 'Compress files into an archive.',
              form: {
                filesToCompress: 'Files to Compress',
              },
              renderer: {
                compact: 'Compress {files} in {root} to {name}',
                detail: {
                  output: 'Output: {name}',
                  root: 'Root: {root}',
                  format: 'Format: {format}',
                  files: 'Files: {files}',
                },
              },
            },
            decompressFile: {
              title: 'Decompress File',
              description: 'Extract an archive into a folder.',
              form: {
                file: 'File',
              },
              renderer: {
                compact: 'Decompress {file} to {root}',
                detail: {
                  file: 'File: {file}',
                  root: 'Root: {root}',
                },
              },
            },
            pullFile: {
              title: 'Pull File',
              description: 'Download a file from a URL into a folder.',
              form: {
                useHeader: 'Use Response File Name',
                useHeaderDescription: 'Name the file after the Content-Disposition header when no file name is set.',
              },
              renderer: {
                compact: 'Pull {url} into {root}',
                detail: {
                  url: 'URL: {url}',
                  root: 'Root: {root}',
                  fileName: 'File Name: {fileName}',
                  useHeader: 'Use Response File Name: {value}',
                },
              },
            },
            updateStartupVariable: {
              title: 'Update Startup Variable',
              description: 'Change the value of a startup variable.',
              renderer: {
                compact: 'Set {variable} to {value}',
                detail: {
                  variable: 'Variable: {variable}',
                  value: 'Value: {value}',
                },
              },
            },
            updateStartupCommand: {
              title: 'Update Startup Command',
              description: 'Change the command used to start the server.',
              renderer: {
                compact: 'Set to {command}',
                detail: {
                  command: 'Command: {command}',
                },
              },
            },
            updateStartupDockerImage: {
              title: 'Update Docker Image',
              description: 'Change the Docker image the server runs in.',
              renderer: {
                compact: 'Set to {image}',
                detail: {
                  image: 'Image: {image}',
                },
              },
            },
            httpRequest: {
              title: 'HTTP Request',
              description: 'Send an HTTP request, for example to a webhook.',
              form: {
                method: 'Method',
                headers: 'Headers',
                headerName: 'Header Name',
                headerValue: 'Header Value',
                body: 'Body',
                timeout: 'Timeout (milliseconds)',
                ignoreErrorStatus: 'Ignore Error Status Codes',
                outputStatusInto: 'Output Status Code Into',
                outputBodyInto: 'Output Response Body Into',
              },
              renderer: {
                compact: 'Send {method} to {url}',
                detail: {
                  request: 'Request: {method} {url}',
                  headers: 'Headers: {headers}',
                  body: 'Body: {body}',
                  timeout: 'Timeout: {timeout}',
                  outputStatusInto: 'Status code into: {variable}',
                  outputBodyInto: 'Response body into: {variable}',
                  ignoreErrorStatus: 'Ignore error status codes: {value}',
                },
              },
            },
          },
        },
        subusers: {
          title: 'Subusers',
          subtitle: '{current} of {max} maximum subusers created.',
          empty: {
            title: 'No Subusers',
            description:
              'Nobody else has been given access to this server. Add a subuser to share it, with only the permissions you choose.',
            descriptionReadOnly: 'Nobody else has been given access to this server.',
          },
          button: {
            createFirstSubuser: 'Create Subuser',
          },
          tooltip: {
            limitReached: 'This server is limited to {max} subusers.',
          },
          table: {
            columns: {
              twoFactorEnabled: '2FA Enabled',
              permissions: 'Permissions',
              ignoredFiles: 'Ignored Files',
            },
          },
          modal: {
            createSubuser: {
              title: 'Create Subuser',
              toast: {
                created: 'Subuser created.',
              },
              form: {
                usernamePlaceholder: 'The username of the account to add.',
                permissions: 'Permissions',
                ignoredFilesDescription:
                  'Files and directories matching these patterns will be hidden from this subuser. Uses gitignore-style glob patterns (e.g. `*.env`, `secrets/`). Prefix a pattern with `!` to un-hide a path that a broader pattern would otherwise exclude.',
                ignoredFilesInherited:
                  'The paths hidden from you are always applied on top of these, and cannot be granted away.',
              },
            },
            updateSubuser: {
              title: 'Update Subuser',
              toast: {
                updated: 'Subuser updated.',
              },
            },
            removeSubusers: {
              title: 'Confirm Subuser Removal',
              content: 'Are you sure you want to remove **{subusers}** from this server?',
            },
            removeSubuser: {
              title: 'Confirm Subuser Removal',
              content: 'Are you sure you want to remove **{username}** from this server?',
              toast: {
                removed: 'Subuser removed.',
              },
            },
          },
        },
        backups: {
          title: 'Backups',
          subtitle: '{current} of {max} maximum backups created.',
          subtitleWithDatabase: '{current} of {max} maximum backups created ({server} server, {database} database).',
          empty: {
            title: 'No Backups',
            description:
              'Nothing on this server can be restored if something goes wrong. Create a backup to keep a copy you can return to later.',
            descriptionReadOnly: 'Nothing on this server can be restored if something goes wrong.',
          },
          tooltip: {
            limitReached: 'This server is limited to {max} backups.',
          },
          table: {
            columns: {
              kind: 'Kind',
              retention: 'Retention',
              locked: 'Locked?',
            },
          },
          badge: {
            deleting: 'Deleting…',
            deleteFailed: 'Deletion failed',
            sourceDeleted: '{name} (deleted)',
          },
          button: {
            browse: 'Browse',
            exportToFiles: 'Export to Files',
            createBackup: 'Create Backup',
            createGroup: 'Create Backup Group',
            offsiteBackups: 'Off-site Backups', // plugged.host
            moveToGroup: 'Move to Group',
            removeFromGroup: 'Remove from Group',
            lock: 'Lock',
            unlock: 'Unlock',
          },
          toast: {
            downloadStarted: 'Download started.',
            restoringBackup: 'Restoring backup...',
            exportStarted: 'Backup export started.',
            locked: 'Backup locked.',
            unlocked: 'Backup unlocked.',
          },
          modal: {
            createBackup: {
              title: 'Create Backup',
              noGroup: 'No group',
              source: 'Source',
              sourceFiles: 'Server Files',
              sourceDatabase: 'Managed Database',
              sourceInstance: 'Managed Database',
              toast: {
                created: 'Backup created.',
              },
            },
            editBackup: {
              title: 'Edit Backup',
              toast: {
                updated: 'Backup updated.',
              },
            },
            restoreBackup: {
              title: 'Restore Backup',
            },
            exportBackup: {
              title: 'Export Backup to Files',
            },
            deleteBackups: {
              title: 'Confirm Backup Deletion',
              content: 'Are you sure you want to delete **{backups}** from this server?',
              alert: {
                skipped:
                  '{backups} will be skipped. Locked backups, backups that have not finished, and backups already being deleted cannot be deleted.',
              },
            },
            deleteBackup: {
              title: 'Confirm Backup Deletion',
              content: 'Are you sure you want to delete **{name}** from this server?',
              toast: {
                started: 'Backup deletion started.',
                deleted: 'Backup deleted.',
              },
            },
            viewMetadata: {
              title: 'Backup Metadata',
            },
          },
        },
        backupGroups: {
          group: 'Backup Group',
          ungrouped: 'Ungrouped',
          noBackups: 'This group has no backups yet.',
          button: {
            createInGroup: 'Create backup in this group',
          },
          badge: {
            allLocked: 'All locked',
          },
          form: {
            noRetentionDescription:
              'With no retention set, this group is just a label and never deletes successful backups automatically.',
          },
          modal: {
            createGroup: {
              title: 'Create Backup Group',
            },
            updateGroup: {
              title: 'Edit Backup Group',
            },
            deleteGroup: {
              title: 'Confirm Backup Group Deletion',
              content:
                'Are you sure you want to delete **{name}**? {backups} in this group will become ungrouped and follow standard rotation.',
              lockBackups: 'Lock backups',
              lockBackupsDescription:
                'Locks all backups in this group before deletion so they cannot be rotated out automatically.',
            },
          },
          toast: {
            created: 'Backup group created.',
            updated: 'Backup group updated.',
            deleted: 'Backup group deleted.',
          },
        },
        systemBackups: {
          title: 'System Backups',
          subtitle: 'Backups taken automatically by the panel. They cannot be modified or deleted.',
        },
        network: {
          title: 'Network',
          subtitle: '{current} of {max} maximum allocations assigned.',
          allocations: {
            title: 'Allocations',
          },
          tooltip: {
            limitReached: 'This server is limited to {max} allocations.',
            locked: 'Locked: only an admin can remove it.', // plugged.host
          },
          table: {
            columns: {
              hostname: 'Hostname',
              port: 'Port',
            },
          },
          toast: {
            created: 'Allocation created.',
            updated: 'Allocation updated.',
            removed: 'Allocation removed.',
            setPrimary: 'Allocation set as primary.',
            unsetPrimary: 'Allocation unset as primary.',
          },
          modal: {
            removeAllocations: {
              title: 'Confirm Allocation Removal',
              content: 'Are you sure you want to remove **{allocations}** from this server?',
              alert: {
                skipped: '{allocations} will be skipped. The primary allocation cannot be removed.',
                // plugged.host
                skippedLocked:
                  '{allocations} will be skipped. The primary allocation and locked allocations cannot be removed.',
              },
            },
            removeAllocation: {
              title: 'Confirm Allocation Removal',
              content: 'Are you sure you want to remove **{allocation}** from this server?',
            },
          },
        },
        firewall: {
          title: 'Firewall',
          subtitle: 'Rules are checked from top to bottom, the first one that matches decides.',
          dropzone: {
            title: 'Drop some files here to import as Firewall Rules',
            subtitle: 'Release to start importing',
          },
          empty: {
            title: 'No Firewall Rules',
            description:
              "Every connection to this server's allocations is allowed. Add a rule to start restricting who can reach it.",
            descriptionReadOnly: "Every connection to this server's allocations is allowed.",
          },
          button: {
            createFirstRule: 'Create Rule',
            addRule: 'Add Rule',
            addDenyAll: 'Deny Everything Else',
          },
          tooltip: {
            limitReached: 'This server is limited to {max} firewall rules.',
          },
          rule: {
            anySource: 'any source',
            anyProtocol: 'TCP & UDP',
            allAllocations: 'all allocations',
            sourceFile: 'file {file}',
            summary: '{protocols} from {sources} to {ports}',
            moreSources: '+{count} more',
            position: '#{position}',
            badge: {
              shadowed: 'Never matches',
            },
            aria: {
              reorder: 'Reorder firewall rule {position}',
              actions: 'Firewall rule {position} actions',
            },
          },
          alert: {
            fallthrough:
              'Traffic that matches none of these rules is **allowed**. Add a deny rule at the bottom that matches everything to turn this into a default deny firewall.',
            notEnforced:
              'This node will not enforce firewall rules. Rules are saved but have no effect, and **this server may refuse to start while any are configured.**',
            unallocatedPorts:
              'These rules reference ports that are not allocated to this server: **{ports}**. The node ignores them until matching allocations exist.',
            limitations:
              'Rules cover traffic reaching this server from elsewhere, both through its published ports and directly on its container address. Connections opened by the node itself are not filtered.',
            shadowed: 'Rule {position} can never match, an earlier rule already covers everything it does.',
            shadowedMany: 'Rules {positions} can never match, earlier rules already cover everything they do.',
            unknownEnforcement:
              'The node could not be reached, so it is unknown whether it currently enforces firewall rules.',
            unsaved: 'You have unsaved changes. Nothing is applied until you save.',
          },
          form: {
            action: 'Action',
            protocols: 'Protocols',
            protocolsDescription: 'Leave empty to match both TCP and UDP.',
            anyProtocol: 'TCP & UDP',
            sources: 'Sources',
            sourcesDescription:
              'IP addresses or networks such as 10.0.0.0/8. A network must have its host bits zeroed. Leave empty to match any source.',
            sourceFile: 'Source File',
            sourceFileDescription:
              'Path of a file in the server directory with one IP address or network per line, lines starting with # are ignored. Its entries are added to the sources above, and the node picks up edits to the file on its own.',
            ports: 'Ports',
            portsDescription:
              'Allocation ports this rule applies to, as single ports or ranges like 25565-25570. Leave empty to match every allocation of the server.',
            preview: 'Preview',
            sourcesCount: '{count} of {max} used',
            invalidSource: '{source} is not a valid IP address or network.',
            tooManySources: 'A rule can have at most {max} sources.',
            invalidPort: '{port} is not a valid port or port range.',
            tooManyPorts: 'A rule can cover at most {max} ports.',
          },
          toast: {
            saved: 'Firewall rules saved.',
            exported: 'Firewall rules exported.',
            imported: 'Firewall rules imported. Review them and save to apply them.',
            importCancelled: 'Import cancelled, your unsaved rules were kept.',
            parseFailed: 'Failed to parse that firewall rule file: {error}',
          },
          modal: {
            unsavedChanges: {
              title: 'Unsaved Changes',
              content: 'You have unsaved firewall rules. Leaving this page now discards them.',
            },
            importReplace: {
              title: 'Replace Unsaved Rules',
              content:
                'You have unsaved firewall rules. Importing replaces every rule with the ones from the file, and your unsaved changes are lost.',
            },
            createRule: {
              title: 'Create Firewall Rule',
            },
            editRule: {
              title: 'Edit Firewall Rule',
            },
            removeRule: {
              title: 'Confirm Rule Removal',
              content: 'Are you sure you want to remove this firewall rule?',
            },
          },
        },
        tunnel: {
          title: 'Connections',
          subtitle: 'Reach other servers directly, without going over the public internet.',
          empty: {
            title: 'Not on the Private Network',
            description:
              'Join to give this server a private address that the servers you connect it to can reach it on.',
            descriptionReadOnly: 'This server has no private address, so no other server can reach it privately.',
          },
          ports: {
            empty: 'No ports offered yet, so nothing can be reached on this server.',
          },
          outgoing: {
            empty: 'This server cannot reach any other server yet. Connect one to start the graph.',
          },
          button: {
            join: 'Join Private Network',
            leave: 'Leave Private Network',
            connect: 'Connect a Server',
            addPort: 'Add Port',
            editPorts: 'Offered Ports',
          },
          action: {
            rename: 'Change Hostname',
            editPorts: 'Edit Offered Ports',
            removeOutgoing: 'Stop Reaching This Server',
            removeIncoming: 'Stop This Server Reaching Us',
            grantOutgoing: 'Let This Server Reach It',
            grantIncoming: 'Let It Reach This Server',
          },
          canvas: {
            hint: 'Click a connection to turn that direction on or off. Drag to move around, hold Ctrl and scroll to zoom, or pinch on a touchscreen.',
            legend: {
              outbound: 'Outbound',
              inbound: 'Inbound',
            },
            edge: {
              outboundActive: 'This server reaches {server}. Click to stop it.',
              outboundInactive: 'This server cannot reach {server}. Click to allow it.',
              inboundActive: '{server} reaches this server. Click to stop it.',
              inboundInactive: '{server} cannot reach this server. Click to allow it.',
            },
            zoomIn: 'Zoom in',
            zoomOut: 'Zoom out',
            fit: 'Recentre',
          },
          node: {
            actions: 'Server actions',
            noPorts: 'Offers no ports, so nothing on it can be reached.',
            noPortsSelf: 'You offer no ports, so nothing on this server can be reached.',
            inboundOnly: 'Reaches this server. Nothing on it can be reached from here.',
            caption: {
              self: 'Other servers reach this one at',
              peer: 'This server reaches it at',
            },
          },
          tooltip: {
            nodeNotOnNetwork: 'The node this server runs on is not on the private network.',
            connectionLimitReached: 'This server is limited to {max} outgoing connections.',
          },
          alert: {
            nodeNotOnNetwork:
              'The node this server runs on is **not on the private network**, so it cannot join. Ask an administrator to enable it for the node.',
            nodeLeftNetwork:
              'The node this server runs on was **taken off the private network**, so none of its connections work. Ask an administrator to put the node back on.',
            bypassesFirewall:
              "Private connections do not pass through this server's firewall rules: the connection itself is the access grant. Every connection works in one direction only, so a server this one reaches cannot reach back unless that is granted separately.",
          },
          form: {
            name: 'Hostname',
            nameDescription:
              'Lowercase letters, digits and dashes, up to 63 characters. A server cannot reach two servers with the same hostname.',
            namePlaceholder: 'Leave empty to derive one from the server name',
            port: 'Port',
            protocols: 'Protocols',
            server: 'Server',
            serverDescription: 'Only servers already on the private network are listed.',
          },
          toast: {
            joined: 'Joined the private network.',
            left: 'Left the private network.',
            renamed: 'Hostname changed.',
            portsSaved: 'Offered ports saved.',
            connected: 'Server connected.',
            disconnected: 'Connection removed.',
          },
          modal: {
            join: {
              title: 'Join the Private Network',
              description:
                'Pick the hostname other servers will reach this one on. Other servers can use the same hostname as long as no server connects to both. You can change it later.',
            },
            rename: {
              title: 'Change Hostname',
              warning:
                'Connected servers pick the new hostname up within a minute, and nothing is disconnected. Anything still using the old one stops resolving, so update it there too - or use **{alias}.tunnel**, which never changes.',
            },
            ports: {
              title: 'Offered Ports',
              description: 'The ports connected servers may reach. Not limited to your allocations.',
              fromAllocations: "Add from this server's allocations",
              count: '{count} of {max} used',
              duplicate: 'The same port is listed more than once.',
            },
            connect: {
              title: 'Connect a Server',
              empty: 'No servers available. A server has to be on the private network before it can be connected.',
              outbound: 'This server reaches {server}',
              inbound: '{server} reaches this server',
              alreadyOn: 'Already connected in this direction.',
              collision: 'This server uses port {port} for its own allocations, so it can never reach {server} on it.',
              collisionReverse:
                '{server} uses port {port} for its own allocations, so it can never reach this server on it.',
              noPermission: 'You are not allowed to grant this from {server}.',
              noPermissionTo: 'You are not allowed to connect to {server}.',
              offersNothing: '{server} offers no ports yet, so there would be nothing to reach.',
              youOfferNothing: 'This server offers no ports yet, so there would be nothing for it to reach.',
              addPortTo: 'Offer on {server}',
              offersNothingAlert:
                '**{server}** offers no ports. Connecting would give you a hostname that resolves but refuses every connection. Someone with access to {server} has to offer a port first.',
            },
            disconnect: {
              title: 'Confirm Connection Removal',
              content: 'Are you sure you want to stop this server from reaching **{server}**?',
              contentIncoming: 'Are you sure you want to stop **{server}** from reaching this server?',
            },
            leave: {
              title: 'Confirm Leaving the Private Network',
              content:
                'This server loses its private address, its offered ports and every connection in both directions. Rejoining assigns a new address.',
            },
          },
        },
        startup: {
          empty: {
            title: 'No Startup Variables',
            description:
              'The egg this server runs on has no settings to change here, so the startup command runs as it is.',
          },
          title: 'Startup',
          variables: 'Variables',
          dockerImageDescription:
            'The Docker image used to run this server. This can be changed to use a different image.',
          dockerImageDescriptionCustom:
            'The Docker image used to run this server. This has been set by an administrator and cannot be changed.',
          toast: {
            startupCommandUpdated: 'Startup command updated.',
            dockerImageUpdated: 'Docker image updated.',
            variablesUpdated: 'Variables updated.',
          },
          modal: {
            unsavedChanges: {
              title: 'Unsaved Changes',
              content:
                'You have unsaved changes to your startup variables. Are you sure you want to leave this page? If you leave, your changes will be lost.',
            },
          },
          predefinedStartupCommands: 'Predefined Startup Commands',
        },
        mounts: {
          title: 'Mounts',
          table: {
            columns: {
              mounted: 'Mounted',
            },
          },
          button: {
            attach: 'Attach',
            detach: 'Detach',
          },
          modal: {
            attachMount: {
              title: 'Attach Mount',
              content: 'Do you want to attach **{name}** to `{target}`?',
              toast: {
                attached: '{name} has been mounted to your server.',
              },
            },
            detachMounts: {
              title: 'Detach Mounts',
              content: 'Do you want to detach **{mounts}** from this server?',
              alert: {
                skipped: '{mounts} will be skipped. Mounts that are not attached cannot be detached.',
              },
            },
            detachMount: {
              title: 'Detach Mount',
              content: 'Do you want to detach **{name}** from `{target}`?',
              toast: {
                detached: '{name} has been removed from your server.',
              },
            },
          },
        },
        devices: {
          title: 'Devices',
          table: {
            columns: {
              attached: 'Attached',
            },
          },
          button: {
            attach: 'Attach',
            detach: 'Detach',
          },
          modal: {
            attachDevice: {
              title: 'Attach Device',
              content: 'Do you want to attach **{name}** to `{target}`?',
              toast: {
                attached: '{name} has been attached to your server.',
              },
            },
            detachDevices: {
              title: 'Detach Devices',
              content: 'Do you want to detach **{devices}** from this server?',
              alert: {
                skipped: '{devices} will be skipped. Devices that are not attached cannot be detached.',
              },
            },
            detachDevice: {
              title: 'Detach Device',
              content: 'Do you want to detach **{name}** from `{target}`?',
              toast: {
                detached: '{name} has been removed from your server.',
              },
            },
          },
        },
        settings: {
          title: 'Settings',
          debugInformation: {
            title: 'Debug Information',
            form: {
              nodeName: 'Node (UUID)',
              locationName: 'Location (UUID)',
              serverUuid: 'Server UUID',
            },
          },
          rename: {
            title: 'Rename Server',
            toast: {
              renamed: 'Server renamed.',
            },
          },
          timezone: {
            title: 'Timezone',
            toast: {
              updated: 'Server timezone updated.',
            },
          },
          autokill: {
            title: 'Auto-Kill',
            form: {
              secondsUntilAutoKill: 'Seconds until auto-kill',
            },
            toast: {
              updated: 'Server auto-kill updated.',
            },
          },
          trash: {
            title: 'Trash',
            toast: {
              updated: 'Server trash settings updated.',
            },
          },
          autostart: {
            title: 'Auto-Start',
            form: {
              behavior: 'Behavior',
            },
            toast: {
              updated: 'Server auto-start behavior updated.',
            },
          },
          reinstall: {
            title: 'Reinstall Server',
            button: 'Reinstall Server',
            content:
              'Reinstalling your server will stop it, and then re-run the installation script that initially set it up. **Some files may be deleted or modified during this process, please back up your data before continuing.**',
            modal: {
              title: 'Reinstall Server',
              button: 'Reinstall',
              startOnCompletion: 'Start the server after the reinstall has finished',
              toast: {
                reinstalling: 'Reinstalling server...',
              },
            },
          },
          // plugged.host: the settings pages, the Pelican panel's settings page (docs/features/server-settings.md)
          nav: {
            label: 'Jump to',
            general: 'Server Information',
            sftp: 'SFTP Information',
            vscode: 'VS Code',
            resources: 'Resources',
            startup: 'Startup',
            version: 'Version',
            behaviour: 'Behaviour',
            notifications: 'Notifications',
            danger: 'Danger Zone',
          },
          general: {
            title: 'Server Information',
            name: 'Server Name',
            description: 'Server Description',
            nameUpdated: 'Updated Server Name',
            descriptionUpdated: 'Updated Server Description',
            uuid: 'UUID',
            identifier: 'Identifier',
            node: 'Hosting Node',
            copyUuid: 'Copy UUID',
            copyIdentifier: 'Copy Identifier',
            limits: 'Limits',
            limit: {
              cpu: 'CPU',
              memory: 'Memory',
              disk: 'Disk Space',
              backups: 'Backups',
              databases: 'Databases',
              allocations: 'Allocations',
            },
            unlimited: 'Unlimited',
            icon: {
              upload: 'Upload Icon',
              delete: 'Delete Icon',
              tooltip: 'Using Egg Icon',
              file: 'File',
              updated: 'Server icon updated',
              deleted: 'Server icon deleted',
            },
          },
          sftp: {
            title: 'SFTP Information',
            description:
              'Connect via any SFTP client (e.g. FileZilla, Cyberduck, WinSCP) to manage your server files directly.',
            connection: 'Connection',
            username: 'Username',
            password: 'Password',
            accountPassword: 'Your Account Password',
            passwordHint: 'Your SFTP password is the same as the password you use to access this panel.',
            sshKey: 'An SSH key from your account',
            sshKeyHint: 'Add one under Account › SSH Keys.',
            copyHost: 'Copy Host',
            copyUsername: 'Copy Username',
            launch: 'Launch in SFTP Client',
            noprofitPassword: 'Your Zaleris Password',
          },
          resize: {
            title: 'Resources',
            description: 'Pick a plan, or switch to advanced to set custom values.',
            planCurrent: 'Current plan',
            planUnavailable: 'Exceeds your remaining allowance',
            planMeta: '{cpu}% CPU · {memory} MB Memory · {disk} MB Disk Space',
            advanced: 'Advanced',
            advancedHint: 'Set CPU, memory and disk manually instead of using a plan.',
            cpu: 'CPU',
            memory: 'Memory',
            disk: 'Disk Space',
            left: '{amount} left',
            save: 'Save resources',
            atLeastOne: 'Every value must be at least 1.',
            overMax: 'More than your account has left.',
            toast: {
              resized:
                'Server Resource Limits updated. To fully use the new resource limits a server restart might be required.',
            },
          },
          startup: {
            title: 'Startup command',
            command: 'Startup Command',
            custom: 'Custom Startup',
            image: 'Docker Image',
            variables: 'Server Variables',
            copyCommand: 'Copy Command',
            enablePreview: 'Enable Preview',
            disablePreview: 'Disable Preview',
            commandUpdated: 'Startup Command Updated. Restart the server to use the new startup command.',
            imageUpdated: 'Docker Image Updated. Restart the server to use the new image.',
            variableUpdated: 'Updated: {variable}',
            check: {
              description:
                "Checked before it is applied: one line that only starts this game server, with variables written as in the egg's own command.",
              button: 'Check & apply',
              applied: 'Startup command checked and applied. Restart the server to use it.',
              refused: 'Not applied',
              tuneNote:
                'On a Minecraft server, neo also tunes the command for a smooth game on the least memory and CPU, and keeps your other choices.',
              optimized: "Applied with neo's tuning",
              reasons: {
                empty: 'Type a command first.',
                tooLong: 'The command is longer than {detail} characters.',
                lineBreak: 'The command must be a single line.',
                controlCharacter: 'The command contains an invisible or control character ({detail}).',
                unclosedPlaceholder: 'This variable is not written whole: {detail}',
                unclosedQuote: 'A quote ({detail}) is opened but never closed.',
                unclosedSubstitution: 'A $(, a backquote or a braced variable is opened but never closed.',
                trailingBackslash: 'The command ends with a backslash.',
                danglingOperator: '{detail} has no command on one side.',
                tooDeep: 'Commands are nested too deeply.',
                unknownVariable: '{detail} is not a variable of this server.',
                commandSubstitution:
                  "It runs a command inside the command ({detail}). Only the ones in the egg's own command may be used.",
                processSubstitution:
                  "It runs a command in place of a file ({detail}). Only the ones in the egg's own command may be used.",
                eval: 'It uses eval, which runs text as a command.',
                heredoc: 'It feeds text into a program with << or <<<.',
                pipeToShell: 'It pipes into {detail}, which runs whatever it reads.',
                parameterExpansion: 'Only plain variables may be used, not {detail}.',
                escapeSequence: 'It contains {detail}, an escape that turns into other characters.',
                background: 'It starts something in the background with &.',
                abuse: 'It matches the abuse rules: {detail}.',
                neoUnavailable: 'neo cannot check commands right now. Try again later.',
                neoBusy: 'neo is busy. Try again in a few seconds.',
                neoLimit: 'You have used up your neo usage for now. Try again once it resets.',
                neoUnlinked: 'neo cannot be used with your account.',
                neoModel: 'The neo model you picked cannot check commands. Pick another one in the chat.',
                neoUnreadable: "neo's answer could not be read. Try again.",
                neoUnsafe: 'neo found it unsafe.',
                neoNotStarting: 'neo says it does not start this game server.',
                neoUnsure: 'neo is not sure it is safe.',
                other: 'The command was not applied.',
              },
            },
          },
          software: {
            title: 'Version and software',
            description: 'Pick the software and version to install. Applying reinstalls the server.',
            label: 'Server software',
            versionLabel: 'Minecraft version',
            versionDescription: 'Only versions available for the selected software are listed.',
            versionLatest: 'Newest release',
            versionsFailed:
              'The version list did not load. Newest release and the current version can still be chosen.',
            button: 'Change and reinstall',
            modal: {
              title: 'Change version and reinstall?',
              content:
                'The server will be stopped and reinstalled with the selected software and version. World and configuration files are kept, but jar files and mod libraries are replaced. Mods and plugins built for the old version may stop working.',
              button: 'Change and reinstall',
            },
            toast: {
              switching:
                'Reinstalling server: the selected software and version are being installed. This can take a few minutes.',
            },
          },
          notifications: {
            title: 'Notifications',
            manual: 'Manual Backup Notifications',
            manualHint: 'Receive an email when a manually created backup for this server completes or fails.',
            scheduled: 'Scheduled Backup Notifications',
            scheduledHint: 'Receive an email when a scheduled backup for this server completes or fails.',
            saved: 'Notification Settings Updated',
          },
          // plugged.host: docs/features/server-upgrades.md
          upgrades: {
            title: 'Upgrades',
            note: 'Extras for this server, paid with your own tokens. You have {balance}.',
            buy: 'Buy · {price}',
            add: 'Add {duration} · {price}',
            runsUntil: 'Runs until {time}.',
            count: '{count} of {max} running.',
            duration: {
              hour: 'an hour',
              hours: '{count} hours',
              day: 'a day',
              days: '{count} days',
            },
            unavailable: {
              max: 'As many as this server may have are running.',
              nodeBusy: 'Not available right now: the node is busy.',
              nodeUnknown: 'Not available right now, try again in a few minutes.',
              unlimited: 'This server has no limit to raise.',
              parked: 'Not while the server is hibernated.',
            },
            kinds: {
              keepAwake: {
                title: 'Keep awake',
                body: "This server won't be stopped, hibernated or deleted for being idle, for {duration}.",
                running: "This server won't be stopped, hibernated or deleted for being idle.",
              },
              boost: {
                title: 'Boost',
                body: '+{memory} memory and +{cpu}% CPU on top of your limits, for {duration}.',
                running: 'More memory and CPU on top of your limits.',
                restart: 'Restart the server to let the game use the extra memory.',
              },
              extraAllocation: {
                title: 'Extra port',
                body: 'One more port for this server, for {duration}.',
                running: 'One more port for this server.',
              },
              extraDatabase: {
                title: 'Extra database',
                body: 'One more database for this server, for {duration}.',
                running: 'One more database for this server.',
              },
              extraBackup: {
                title: 'Extra backup slot',
                body: 'One more backup for this server, for {duration}.',
                running: 'One more backup for this server.',
              },
              cardColor: {
                title: 'Card colour',
                body: "A colour for this server's card in your server list, for good.",
                running: 'Shown on your server list. Changing it is free.',
              },
            },
            confirm: {
              price: 'This costs {price}. You have {balance}.',
              short: 'This costs {price} and you have {balance}. Earn tokens first.',
              earn: 'Earn tokens',
            },
            color: {
              pick: 'Pick a colour',
              free: 'Changing the colour is free.',
              change: 'Change colour',
              save: 'Save colour',
              names: {
                blue: 'Blue',
                cyan: 'Cyan',
                teal: 'Teal',
                green: 'Green',
                yellow: 'Yellow',
                orange: 'Orange',
                red: 'Red',
                pink: 'Pink',
                grape: 'Purple',
                violet: 'Violet',
              },
            },
            offer: {
              extraAllocation: {
                title: 'Port limit reached',
                body: 'Add one more port for {duration} · {price}.',
                button: 'Add a port · {price}',
              },
              extraDatabase: {
                title: 'Database limit reached',
                body: 'Add one more database for {duration} · {price}.',
                button: 'Add a database · {price}',
              },
              extraBackup: {
                title: 'Backup limit reached',
                body: 'Add one more backup slot for {duration} · {price}. Your backups stay when it ends.',
                button: 'Add a slot · {price}',
              },
              keepAwake: {
                title: 'Stopped while nobody used it',
                body: 'This server was stopped after a while without use, and is hibernated if that goes on. Keep it awake for {duration} · {price}.',
                button: 'Keep awake · {price}',
              },
              keepAwakeParked: {
                title: 'Keep it awake',
                body: 'A keep-awake pass keeps this server from being deleted while it runs, and from being hibernated again once it is back. {duration} · {price}.',
                button: 'Keep awake · {price}',
              },
            },
            toast: {
              bought: '{title} runs until {time}.',
              boughtNoEnd: '{title} bought.',
              color: 'Card colour saved.',
            },
          },
          // plugged.host: a server paid monthly with Zaleris Funds (docs/features/dedicated.md)
          billing: {
            title: 'Billing',
            note: 'This server is paid from Zaleris Funds in 30-day periods.',
            price: '{price} / 30 days',
            paidUntil: 'Paid until {date}. Renews from your Funds.',
            ends: 'Ends on {date}.',
            unpaid: 'Not paid since {since}: deleted on {date} unless paid.',
            ownerOnly: 'Only the owner can change its billing.',
            renewalOn: 'Turn off auto-renew',
            renewalOff: 'Enable auto-renew',
            enableTerms:
              'Deduct {price} from my Zaleris Funds every 30 days from {date}, immediately if overdue. Renewals continue until I turn them off here in Billing.',
            payAhead: 'Pay for 30 more days',
            allServers: 'All paid servers',
            confirm: {
              title: 'Turn renewal off?',
              body: '{name} keeps running until {date}. Then it is stopped, and deleted 3 days later unless paid.',
              button: 'Turn off',
            },
            confirmPay: {
              title: 'Pay for 30 more days?',
              body: '{price} is taken from your Funds now, and {name} is paid until {date}.',
              button: 'Pay {price}',
            },
            toast: {
              off: 'Renewal is off. The server runs until {date}.',
              on: 'Renewal is on. The server renews from your Funds.',
              paid: 'Paid {price}. Paid until {date}.',
            },
          },
          danger: {
            title: 'Danger Zone',
            note: 'Actions in this area are destructive and directly affect your server runtime. Ensure you have backed up any critical data or world files before proceeding.',
            reinstallTitle: 'Reinstall Server',
            reinstallBody:
              'Reinstalling your server will stop it, and then re-run the installation script that initially set it up. Some files may be deleted or modified during this process, please back up your data before continuing.',
            reinstallButton: 'Reinstall',
            reinstallModalTitle: 'Are you sure you want to reinstall the server?',
            reinstallModalBody:
              'Some files may be deleted or modified during this process, please back up your data before continuing.',
            reinstallConfirm: 'Yes, Reinstall',
            reinstallStarted: 'Reinstall Started',
            deleteBody: 'This action cannot be undone and all data will be permanently lost.',
          },
          delete: {
            title: 'Delete Server',
            button: 'Delete Server',
            modal: {
              title: 'Are you sure you want to delete this server?',
              content: 'This action cannot be undone and all data will be permanently lost.',
              typeName: "Type the server's name to confirm",
              button: 'Delete Server',
            },
            toast: {
              deleted: 'The server has been deleted successfully.',
            },
          },
        },
        // plugged.host
        queue: {
          title: 'Waiting to start',
          subtitle: 'Your start request for {server} is in the queue.',
          heading: 'Getting your server ready',
          body: {
            start:
              'This node is busy right now. Your server will start automatically as soon as there is room — you do not need to press anything.',
            restart:
              'This node is busy right now. Your restart will run automatically as soon as there is room — your server keeps running until then.',
          },
          position: {
            label: 'Your place',
            value: '{position} in line',
            next: 'You are next',
            priority: 'Priority',
          },
          waited: 'Waiting {time}',
          capNote: 'Starts within {seconds} seconds at the latest',
          capReached: 'Starting now',
          noCap: 'No time limit: your server starts as soon as the node has room.',
          reason: {
            memory:
              'The memory on this node is above {limit}%. Starting another server now would slow down every server on it, including yours.',
            cpu: 'The CPU on this node is above {limit}%. Starting another server now would slow down every server on it, including yours.',
            cleared: 'The node has room again. Your server is starting.',
          },
          usage: {
            memory: 'Memory',
            cpu: 'CPU',
          },
          priority: {
            plus: {
              heading: 'You have {app} {name}',
              body: '{name} puts your servers ahead of everyone without it in this line.',
            },
            plusplus: {
              heading: 'You have {app} {name}',
              body: '{name} puts your servers at the front of this line, ahead of {plus}.',
            },
          },
          // plugged.host: a central plan's place in line and the next plan's (docs/features/central-plans.md)
          planPriority: 'Your {name} plan puts your servers ahead in this line.',
          planOffer: {
            heading: 'Start sooner with {name}',
            body: '{name} would start this server {count} places earlier.',
            button: 'See plans',
          },
          plusOffer: {
            heading: 'Skip ahead with {app} {name}',
            body: '{name} is {cost} tokens a month: priority in this line for all your servers and the {name} locations.',
            button: 'Get {name}',
          },
          // plugged.host: docs/features/promos.md#offers
          offers: {
            premium: '{name} goes first in this line, ahead of everyone.',
            premiumLink: 'See {name}',
          },
          move: {
            heading: 'Move to a quieter node',
            body: 'We can move this server to {node}, which is not busy. Your files come with it.',
            note: 'The server goes offline while it copies and its address changes. It starts again by itself once the move finishes.',
            button: 'Move the server',
            tooBig: 'This server is too large to move quickly, so waiting here is the faster option.',
            modal: {
              title: 'Move this server to {node}?',
              content:
                "The server stays offline until the copy finishes, and its IP address and port will change. Anything pointing at the old address — a domain, a bookmark, a player's server list — has to be updated.",
            },
          },
          toast: {
            moveStarted: 'The move has started. Your server will be back once the files finish copying.',
          },
          leave: 'Cancel and go back',
          passNote: 'After your server starts, the next {minutes} minutes of starts skip this page.',
        },
        // plugged.host
        waitingRoom: {
          title: 'Ad-funded start',
          subtitle: 'Getting {server} ready',
          heading: 'These ads are paying for your server',
          body: 'Free servers are paid for by ads like the ones on this page. Leave them in view for up to {seconds} seconds — the console opens by itself, and the server is already booting while you wait.',
          waitLabel: 'Opening the console',
          seconds: 'in {seconds} s',
          ready: 'any moment now',
          // plugged.host: the day pass sold in the room (docs/features/ads.md#day-pass)
          skip: {
            heading: 'Skip the wait',
            body: 'One pass lets every start of yours skip this screen, on all your servers. You have {balance}.',
            running: 'Your day pass runs until {time}.',
            button: 'Skip the wait for {hours} · {tokens}',
            earn: 'Earn tokens',
            premium: '{name} skips this',
            toast: {
              bought: 'Day pass bought: no waiting room until {time}.',
            },
          },
        },
        // plugged.host
        limbo: {
          title: 'Server hibernated',
          body: 'This server was idle for a while, so it was moved to hibernation to free up capacity. Restore it to bring it back online.',
          entered: 'Hibernated {time}',
          deletesAt: 'It will be deleted {time}, with its files, unless you restore it before then.',
          failed: 'The last restore failed: {error}',
          costLabel: 'Restore cost',
          balanceLabel: 'Your balance',
          tokens: '{count} tokens',
          pick: {
            title: 'Choose a location',
            body: 'The location this server came from is full right now. Pick one of your locations to restore it there. Its address will change.',
            none: 'None of your locations has room for this server right now. Try again later.',
          },
          parking:
            'This server is being moved to hibernation: it is backed up and then removed from its node. Keep it to stop that.',
          restoring:
            'Your server is on its way back to a live node. This takes a few minutes; the console opens again as soon as it has arrived.',
          button: {
            restore: 'Restore server',
            keep: 'Keep server',
          },
          modal: {
            content: 'Restoring will spend {cost} tokens and move your server back to a live node.',
            contentFree: 'Restoring moves your server back to a live node.',
            confirm: 'Confirm',
          },
          toast: {
            restoring: 'Your server is being restored.',
            insufficient: 'You need {cost} tokens to restore this server.',
            failed: 'Restore could not be started. No tokens were spent.',
            locationFull:
              'There is no room for this server there right now. Pick a location below. No tokens were spent.',
          },
        },
        // plugged.host
        transfer: {
          title: 'Transfer',
          subtitle: 'Move this server to another location. Files, worlds and backups come along.',
          unknownLocation: 'Unknown location',
          current: 'Current',
          currentLocation: 'Current location',
          anotherNode: 'Another node here',
          address: 'Address',
          data: 'Data',
          backups: 'Backups',
          backupsValue: '{count} · {size}',
          none: 'None',
          downtime: 'Offline for about',
          choose: 'Pick a location',
          full: 'Full',
          locked: 'Locked',
          ms: '{ms} ms',
          moveTo: 'Move to {location}',
          speed: 'Speed',
          eta: 'Left',
          attempt: 'Attempt',
          attemptValue: '{attempt} of {max}',
          newAddress: 'New address',
          from: 'From',
          to: 'To',
          safe: 'Your server stays on its current node until the copy has been verified on the new one. If a node fails, another one in the same location takes over; if none can, the server simply stays where it was.',
          timeline: 'Activity',
          history: 'Earlier moves',
          historyState: {
            completed: 'Moved',
            failed: 'Failed',
            cancelled: 'Cancelled',
          },
          steps: {
            prepare: 'Prepare',
            stop: 'Stop',
            copy: 'Copy',
            verify: 'Verify',
            start: 'Start',
          },
          state: {
            queued: 'Waiting for its turn',
            preparing: 'Getting ready',
            stopping: 'Stopping the server',
            copying: 'Copying files',
            finalizing: 'Verifying on the new node',
            starting: 'Starting on the new node',
            retrying: 'Trying another node',
            checking: 'Checking the copy',
            cancelling: 'Cancelling',
            completed: 'Moved',
            failed: 'Move failed',
            cancelled: 'Move cancelled',
          },
          stateHint: {
            completed: 'Everything arrived and was verified.',
            failed: 'Nothing was lost: the server is still on its original node with all its files.',
            cancelled: 'The server stayed where it was.',
          },
          help: {
            safeTitle: 'Nothing gets lost',
            safeBody: 'The old copy is only removed after the new one has been checked, byte for byte.',
            retryTitle: 'Automatic retries',
            retryBody: 'If a node drops out mid-move, another node in the same location takes over.',
            addressTitle: 'New address',
            addressBody:
              'The hostname follows the node. Subdomains update themselves; direct connections need the new address.',
          },
          blocked: {
            disabled: 'Moving servers is turned off at the moment.',
            busy: 'This server is already being moved.',
            suspended: 'Suspended servers cannot be moved.',
            installing: 'The server is still installing.',
            restoring: 'A backup is being restored.',
            backupRunning: 'A backup is running. Try again once it is done.',
            cooldown: 'This server was moved recently. You can move it again in {time}.',
          },
          reasons: {
            noNode: 'no node with room was available',
            copyFailed: 'the copy was interrupted',
            skippedMoved: 'it had been moved in the meantime',
            stalled: 'the copy made no progress',
            unfinalized: 'the new node did not confirm the copy',
          },
          events: {
            requested: 'Move to {location} requested',
            adopted: 'Transfer started by an administrator',
            destination: 'Node reserved in {location}',
            retrying: 'Attempt {attempt} of {max}',
            attemptFailed: 'Attempt {attempt} failed: {reason}',
            copied: 'Verified on the new node',
            portVariable: '{name} set to {port}',
            completed: 'Moved, new address {address}',
            endedFailed: 'Move failed, the server stayed where it was',
            cancelling: 'Cancelling',
            endedCancelled: 'Move cancelled',
            started: 'Server started on the new node',
            startFailed: 'The server could not be started automatically, start it from the console',
            restarted: 'The server is running again',
            restartFailed: 'The server could not be restarted automatically',
          },
          button: {
            move: 'Move',
            cancel: 'Cancel move',
          },
          modal: {
            title: 'Move to {location}?',
            content:
              'The server stops, copies to {location} and starts again there. It is offline for about {time}. Its address changes, so update anything that connects to it directly; subdomains update themselves.',
          },
          cancelModal: {
            title: 'Cancel the move?',
            content: 'The server stays where it is and starts again if it was running.',
          },
          toast: {
            requested: 'Move started',
            cancelled: 'Cancelling the move…',
            cancelFailed: 'The move can no longer be cancelled.',
          },
        },
        // plugged.host
        minecraft: {
          content: {
            title: 'Plugins & Mods',
            titlePlugins: 'Plugins',
            titleMods: 'Mods & Modpacks',
            subtitlePlugins:
              'Browse Modrinth and install plugins straight onto this server. Only plugins for your server software and Minecraft version are listed.',
            subtitleMods:
              'Browse Modrinth and install mods and modpacks straight onto this server. Only content for your loader and Minecraft version is listed.',
            noLoader:
              "The server software could not be told from this server's egg, so there is nothing to install plugins or mods into.",
            button: {
              view: 'View on {source}',
              rescan: 'Rescan',
              confirm: 'Confirm',
            },
            installed: {
              heading: 'Installed on this server',
              identifying: 'Identifying {count}…',
              empty: 'No plugins or mods are installed yet.',
              unknown: 'Unknown',
              identifyUnknown:
                'This jar could not be identified on Modrinth, CurseForge or SpigotMC, and it names no plugin or mod inside.',
              missingHint: 'This plugin will not load without {name}. Install it from the list below.',
              confidence: {
                hash: 'Exact match (file hash)',
                fingerprint: 'Exact match (CurseForge fingerprint)',
                name: 'Matched by name',
                metadata: 'Read from the jar',
                unknown: 'Not identified',
              },
              badge: {
                disabled: 'Disabled',
                missing: 'needs {name}',
              },
              button: {
                updateTo: 'Update to {version}',
                identify: 'Identify',
              },
              modal: {
                delete: {
                  title: 'Delete {name}?',
                  content: 'Removes {file} from /{directory}. The server keeps running it until the next restart.',
                  withData: 'Also delete its folder /{folder} (configs and data)',
                  withDataDescription: 'Leave this off to keep the settings in case you install it again.',
                },
                update: {
                  title: 'Update {name} to {version}?',
                  content: 'The new build is downloaded and the old jar removed. Your configs stay as they are.',
                },
              },
              toast: {
                enabled: '{name} enabled. Restart the server to apply the change.',
                disabled: '{name} disabled. Restart the server to apply the change.',
                deleted: '{name} deleted. Restart the server to apply the change.',
                updating: 'Downloading {file}. Restart the server to apply the change.',
                identified: 'Identified as {name}',
              },
            },
            browse: {
              search: 'Search Modrinth...',
              searchCurseforge: 'Search CurseForge...',
              searchSpigotmc: 'Search SpigotMC...',
              filters: {
                trigger: 'Filter',
                heading: 'Filters',
                apply: 'Apply filters',
                reset: 'Reset',
                indicator: 'Active filters',
                remove: 'Remove filter',
              },
              columns: {
                trigger: 'Column manager',
                heading: 'Columns',
              },
              filter: {
                source: 'Source',
                kind: 'Type',
                version: 'Minecraft version',
              },
              kind: {
                plugin: 'Plugins',
                mod: 'Mods',
                modpack: 'Modpacks',
              },
              table: {
                project: 'Project',
                downloads: 'Downloads',
                categories: 'Categories',
                more: 'and {count} more',
              },
              emptyHeading: 'Nothing found',
              empty:
                'Try a different search term, or clear the Minecraft version filter - not every author lists every version they support.',
              externalHint:
                'This plugin is premium or hosted outside SpigotMC, so it cannot be installed from here. Open it on SpigotMC, or look for it on Modrinth.',
              // plugged.host: a central plan without one-click installs (docs/features/central-plans.md)
              planHint:
                'One-click installs come with the Pro plan and up. You can still upload plugins and mods in Files.',
              badge: {
                installed: 'Installed',
                external: 'External download',
                plan: 'Pro',
              },
              button: {
                quickInstall: '1-Click Install',
                versions: 'Versions',
              },
              modal: {
                title: 'Install {name}',
                noVersions: 'No version of it fits this server.',
                loose:
                  'No build lists Minecraft {version}, so all builds are shown. Take the newest one and test it - most work anyway.',
                spigotLatestOnly: 'SpigotMC only offers the latest build for download.',
                clientOnly: 'The author marks this project as client-side only, so it may do nothing on a server.',
              },
              toast: {
                installed:
                  'Installation started: {file} is being downloaded into {directory}/. Restart the server to load it.',
              },
            },
          },
          settings: {
            title: 'Game Settings',
            empty: 'None of the settings files are on the server yet. Start it once so it writes them, then come back.',
            noMatch: 'No setting in this file matches that search.',
            propertiesNote:
              'Comments, the order of the keys and keys not shown here stay as they are. The ports and the RCON password are set by the panel.',
            yamlNote:
              'Comments and everything else in the file stay as they are. Lists and values over several lines are not shown here: edit the file as text for those.',
            button: {
              editText: 'Edit as Text',
              restart: 'Restart server',
            },
            toast: {
              saved: '{file} saved ({count} changed). Restart the server to apply it.',
              restarting: 'Server restarting',
            },
            restart: {
              title: 'Restart the server now?',
              description:
                'The server stops and starts again so it reads the saved settings. Anyone playing is disconnected while it restarts.',
            },
          },
          players: {
            title: 'Players',
            subtitle: 'Choose who may join this server and who has operator powers.',
            unreachableHeading: 'Player lists unavailable',
            unreachable:
              'The server could not be reached, so its whitelist and operator list could not be read. Please try again in a moment.',
            section: {
              title: 'Whitelist',
              description: 'While the whitelist is on, only the players listed below can join.',
            },
            enforced: 'Only allow whitelisted players',
            offlineMode:
              'This server does not check accounts with Mojang, so anyone can play under any name. The whitelist matches on the name alone.',
            search: 'Search players',
            emptyHeading: 'No players yet',
            emptyBody: 'Nobody is whitelisted or an operator on this server. Add a player to get started.',
            noMatch: 'No player matches that search.',
            unnamed: 'Name not known yet',
            lastPlayed: 'Last played {date}',
            table: {
              player: 'Player',
              whitelisted: 'Whitelisted',
              operator: 'Operator',
              banned: 'Banned',
            },
            badge: {
              operator: 'Level {level}',
              banned: 'Banned',
              online: 'Online',
            },
            button: {
              refresh: 'Reload',
              add: 'Add player',
              whitelist: 'Whitelist',
              unwhitelist: 'Remove from whitelist',
              op: 'Make operator',
              deop: 'Remove operator',
              ban: 'Ban',
              pardon: 'Pardon',
            },
            form: {
              name: 'Minecraft username',
              nameOnline: 'The name has to be an existing Minecraft account.',
              nameOffline: 'This server does not check accounts, so the name is taken exactly as you type it.',
              nameInvalid: 'A Minecraft name has 1 to 16 letters, digits and underscores.',
              access: 'Give them',
              accessWhitelist: 'Access to the server',
              accessOperator: 'Operator powers',
              accessBoth: 'Access and operator powers',
              reason: 'Reason',
            },
            modal: {
              add: {
                title: 'Add player',
              },
              unwhitelist: {
                title: 'Remove {name} from the whitelist?',
                content: 'They can no longer join, and are disconnected right away if they are playing.',
              },
              op: {
                title: 'Make {name} an operator?',
                content:
                  'Operators can run commands, change the game and edit the world. Only give this to people you trust.',
              },
              deop: {
                title: 'Remove operator from {name}?',
                content: 'They keep their access to the server but lose every operator command.',
              },
              ban: {
                title: 'Ban {name}?',
                content: 'They are disconnected and cannot join again until they are pardoned.',
              },
            },
            toast: {
              whitelisted: '{name} whitelisted.',
              unwhitelisted: '{name} removed from the whitelist.',
              opped: '{name} is now an operator.',
              deopped: '{name} is no longer an operator.',
              banned: '{name} is banned.',
              pardoned: '{name} is pardoned.',
              enforcedOn: 'Whitelist turned on.',
              enforcedOff: 'Whitelist turned off.',
              atNextStart: 'Saved to the server files - it applies the next time the server starts.',
            },
            details: {
              back: 'All players',
              online: 'Online',
              offline: 'Offline',
              bedrock: 'Bedrock',
              copyUuid: 'Copy the UUID',
              saved: 'Last saved {date}',
              savedNote:
                'Shown as of the last save. A running server saves its players every few minutes and when they leave.',
              noData:
                'Nothing is saved for this player yet. Their details show here once they have played and the server has saved.',
              damaged:
                'The player data file could not be read. Minecraft falls back to its previous version, or starts them over at the spawn.',
              gameMode: 'Game mode',
              gameModes: {
                survival: 'Survival',
                creative: 'Creative',
                adventure: 'Adventure',
                spectator: 'Spectator',
              },
              reason: {
                notRunning: 'Start the server to do this.',
                notOnline: 'The player is not online.',
                noConsole: 'This needs access to the console.',
                stopFirst: 'Stop the server to change saved data.',
                noFiles: 'This needs permission to change files.',
              },
              vitals: {
                title: 'Health and experience',
                health: 'Health',
                food: 'Food',
                level: 'Level {level}',
                points: '{points} points in total',
                heal: 'Heal',
                feed: 'Feed',
                kill: 'Kill',
                killTitle: 'Kill {name}?',
                killContent: 'They die in the game and drop what they carry, unless keepInventory is on.',
              },
              access: {
                title: 'Access',
                whitelisted: 'Whitelisted',
                operator: 'Operator',
                banned: 'Banned',
                unnamed: "The lists need the player's name, which the server does not know yet.",
              },
              inventory: {
                title: 'Inventory',
                equipment: 'Armor and off hand',
                main: 'Inventory',
                hotbar: 'Hotbar',
                enderChest: 'Ender chest',
              },
              position: {
                title: 'Position',
                coordinates: 'Coordinates',
                dimension: 'Dimension',
                respawn: 'Respawn point',
                lastDeath: 'Last death',
                unknown: 'Not set',
                teleport: 'Teleport',
                overworld: 'Overworld',
                nether: 'The Nether',
                end: 'The End',
              },
              teleport: {
                title: 'Teleport {name}',
                coordinates: 'Coordinates',
                spawn: 'World spawn',
                player: 'To a player',
                current: 'The one they are in',
                target: 'Player',
                noTargets: 'There is no other player to teleport to.',
                spawnHint: 'The spawn point of the world the server loads.',
                live: 'They are moved right away.',
                file: 'The server is stopped: their saved position changes, and they appear there when they next join.',
                submit: 'Teleport',
              },
              stats: {
                title: 'Statistics',
                empty: 'No statistics saved yet.',
                playTime: 'Play time',
                playerKills: 'Player kills',
                mobKills: 'Mob kills',
                deaths: 'Deaths',
                kdr: 'Kills per death',
                distance: 'Distance travelled',
                blocks: '{count} blocks',
                mined: 'Blocks mined',
                used: 'Items used',
                killed: 'Mobs killed',
                nothing: 'None yet',
                ways: {
                  walk: 'Walking',
                  sprint: 'Sprinting',
                  crouch: 'Sneaking',
                  swim: 'Swimming',
                  fall: 'Falling',
                  climb: 'Climbing',
                  fly: 'Flying',
                  aviate: 'Gliding with elytra',
                  boat: 'By boat',
                  minecart: 'By minecart',
                  horse: 'On horseback',
                  pig: 'On a pig',
                  strider: 'On a strider',
                  walkOnWater: 'Walking on water',
                  walkUnderWater: 'Walking under water',
                },
              },
              remove: {
                title: 'Delete player data',
                description: 'Only while the server is stopped. Tick what should go.',
                xp: 'Experience',
                inventory: 'Inventory and armor',
                enderChest: 'Ender chest',
                playerData: 'Player data file',
                playerDataHint: 'Everything the server saved about them: they start over at the spawn.',
                statistics: 'Statistics',
                advancements: 'Advancements',
                missing: 'Nothing saved',
                submit: 'Delete',
                confirmTitle: 'Delete the selected data of {name}?',
                edited: 'The player data file is rewritten; its previous version stays next to it as {file}.',
                trash: 'Deleted files go to the trash.',
                gone: 'Deleted files cannot be brought back.',
              },
              toast: {
                healed: '{name} was healed.',
                fed: '{name} was fed.',
                killed: '{name} was killed.',
                gameMode: '{name} now plays in {mode}.',
                teleported: '{name} was teleported.',
                nextJoin: 'Saved to their file - it applies when they next join.',
                deleted: 'The selected data of {name} was deleted.',
              },
            },
          },
          worlds: {
            title: 'Worlds',
            subtitle:
              'Download, upload, regenerate or switch worlds. Changing how a world is generated starts a new one.',
            running: 'Stop the server to upload, generate or change the options of the active world.',
            stopFirst: 'Stop the server first',
            deletesCurrent: 'Your current world will be deleted!',
            importing: 'Importing the uploaded world…',
            importFailed: 'The world could not be imported: {error}',
            modifiedAt: 'Last saved {date}',
            badge: {
              active: 'Active',
              notGenerated: 'Not generated yet',
              notGeneratedHint: 'The server creates this world the next time it starts.',
              nether: 'Nether',
              theEnd: 'The End',
            },
            stats: {
              difficulty: 'Difficulty',
              gamemode: 'Game mode',
              hardcore: 'Hardcore',
              on: 'On',
              off: 'Off',
              modified: 'Last saved',
              never: 'Not yet',
            },
            button: {
              stop: 'Stop server',
              refresh: 'Rescan',
              options: 'Options',
              generate: 'Generate',
              activate: 'Use this world',
              download: 'Download',
              files: 'Files',
              delete: 'Delete',
              create: 'Create new world',
              uploadSubmit: 'Upload and replace',
            },
            upload: {
              title: 'Upload a world',
              hint: 'Drop a .zip or .tar.gz here, or click to choose.',
              failed: 'The upload failed. Check the file and try again.',
            },
            help: {
              uploadTitle: 'Bring your singleplayer world',
              uploadBody:
                "In Minecraft, open .minecraft/saves, zip your world's folder and drop the zip above. The folder with level.dat is found wherever it is inside.",
              safeTitle: 'Nothing gets lost by accident',
              safeBody:
                'Options, Generate and Upload replace the active world. With "Keep a copy" on, the old world stays in this list.',
              switchTitle: 'More than one world',
              switchBody:
                'Worlds you upload or keep sit side by side. "Use this world" picks which one the server loads on its next start.',
            },
            modal: {
              options: {
                title: 'World options',
              },
              generate: {
                title: 'Generate a new {world}?',
              },
              activate: {
                title: 'Use {world}?',
                content: 'The server loads this world from its next start. Your current world stays where it is.',
              },
              delete: {
                title: 'Delete {world}?',
                content: 'Deletes {folders} for good.',
                trash: 'Moves {folders} to the trash, where they can be restored from for a while.',
              },
            },
            form: {
              name: 'World name',
              nameInvalid:
                '1 to 64 letters, digits, spaces, dots, dashes and underscores, starting with a letter or digit.',
              nameTaken: 'Another world already has this name. Use "Use this world" on it instead.',
              seed: 'Seed',
              seedRandom: 'Random',
              generator: 'Generator settings',
              type: 'World type',
              structures: 'Generate structures',
              datapacks: 'Data packs',
              datapacksPlaceholder: 'New tag',
              newSeed: 'Use a new random seed',
              keep: 'Keep a copy of the current world',
              keepRenamed: 'Kept in this list under a new name (counts towards your disk).',
              keepAsIs: 'Kept in this list as it is (counts towards your disk).',
              archiveInvalid: 'Choose a .zip, .tar, .tar.gz, .tgz, .tar.xz or .tar.zst file.',
            },
            toast: {
              stopping: 'Stopping the server…',
              recreated: 'The world {world} was reset.',
              startToPlay: 'Start the server to play it.',
              kept: 'The old world was saved as {name}. Start the server to play the new one.',
              activated: 'The server will load {world}. Restart the server to apply the change.',
              deleted: '{world} deleted',
              saving: 'Saving the world first …',
              importStarted: 'Importing the uploaded world…',
              imported: 'The uploaded world is now {world}.',
            },
          },
          logCheck: {
            clean: 'No problems found in the server log.',
            open: 'View on mclo.gs',
            problemsOne: 'Your server log has a problem',
            problems: 'Your server log has {count} problems',
            errorsOne: 'Your server log has an error in it',
            errors: 'Your server log has {count} errors in it',
            fix: 'Fix: {fix}',
            more: '…and {count} more',
            errorsBody: 'No known cause was recognised, but neo can read the errors and fix it.',
            errorsBodyNoNeo: 'mclo.gs found no known problem behind them. The full log shows where they come from.',
            ask: 'Ask neo to fix it',
            view: 'View log',
          },
          bedrock: {
            content:
              'Installs Geyser and Floodgate so Bedrock (mobile and console) players can join. Java players are unaffected.',
            join: 'Bedrock players join on (tap to copy):',
            restart: 'The server is running and restarts once Geyser is installed.',
            button: {
              add: 'Add Bedrock support',
              update: 'Update Geyser',
            },
            toast: {
              installed: 'Geyser is installed. Bedrock players join on {address}.',
              updated: 'Geyser is updated. Bedrock players join on {address}.',
              noFloodgate:
                'Floodgate has no build for this Minecraft version, so Bedrock players need a Java account to join.',
            },
          },
          modpacks: {
            noLoaders: "This server's game cannot run Fabric, Quilt, Forge or NeoForge, so it cannot take a modpack.",
            running: 'Stop the server to install a modpack.',
            modal: {
              title: 'Install {name}',
              warning:
                'The server is switched to the loader and Minecraft version this pack needs, reinstalled, and then the pack files are placed. Your world is kept. The exact loader build of the pack cannot be pinned, so a pack that demands one specific build may still need manual work.',
              noVersions: 'This modpack has no version for a loader this server can run.',
              clean: 'Remove the mods installed now',
              cleanDescription:
                'Mods from another pack usually clash with this one. They go to the trash when the server has one.',
            },
            step: {
              download: 'Downloading the pack…',
              software: 'Reinstalling the server…',
              files: 'Downloading mods…',
              overrides: 'Unpacking configs…',
              done: 'Done.',
              failed: 'Failed.',
            },
            state: {
              queuedHeading: 'Modpack installation started',
              queued:
                '{name} is being installed. The server is reinstalled first, then the pack files are placed - this takes a few minutes.',
              software: '({loader}, Minecraft {version})',
              doneHeading: 'Modpack installed',
              done: '{name} is installed and {count} files were downloaded onto the server. Start it and watch the console.',
              skipped: 'Not downloaded, add these by hand: {files}',
              overridesSkipped:
                'The configuration files bundled with the pack were too large to apply automatically - download the pack from Modrinth and upload its overrides folder through the file manager.',
              failedHeading: 'Modpack installation failed',
              failed:
                '{name} could not be installed. Check the console and the file list before starting the server. {error}',
            },
          },
          setup: {
            title: 'Set up your server',
            nav: 'Set up',
            subtitle:
              'A few questions, and your server is configured the way you want it. You can change any of it later.',
            gate: 'Finish setting up your server first. This server was just created and still needs its server software chosen. The rest of the panel opens up as soon as you are done here.',
            finish: 'Finish setup',
            callout: {
              heading: 'Your server is not set up yet',
              body: 'Pick your server software, a modpack, and who is allowed to join - we will write the files for you.',
              action: 'Start setup',
            },
            steps: {
              software: {
                title: 'Server software',
                description: 'Which server this is, and which Minecraft version it runs.',
              },
              modpack: {
                title: 'Modpack',
                description: 'Optional. Install a ready-made modpack instead of setting one up by hand.',
              },
              bedrock: {
                title: 'Bedrock support',
                description: 'Let players on phones, tablets and consoles join your Java server.',
              },
              accounts: {
                title: 'Player accounts',
                description: 'Whether players need a paid Minecraft account to join.',
              },
              access: {
                title: 'Who is it for',
                description: 'A private server for friends, or open to anyone.',
              },
              players: {
                title: 'Players',
                description: 'Who may join, and who is allowed to run the place.',
              },
            },
            software: {
              label: 'Server software',
              descriptions: {
                plugins: 'The standard server. Supports Bukkit, Spigot and Paper plugins.',
                fabric: 'Lightweight mod loader. Use for Fabric mods.',
                neoforge: 'Modern Forge fork. Use for NeoForge mods.',
                forge: 'The classic mod loader. Use for Forge mods and older modpacks.',
              },
              version: 'Minecraft version',
              latest: 'Latest (recommended)',
              versionHint: 'Leave this on Latest and your server follows new Minecraft releases on its next reinstall.',
            },
            modpack: {
              label: 'Modpack',
              none: 'No modpack - just the plain server',
              card: 'A ready-made pack of mods. It brings its own loader and Minecraft version.',
              another: 'Pick another pack',
              search: 'Search Modrinth for a modpack',
              nothing: 'Nothing found',
              hint: 'A modpack brings its own loader and Minecraft version, so it overrides the two answers in the previous step. Packs that require one exact Forge or NeoForge build may still need manual work afterwards.',
              version: 'Modpack version',
              versionHint:
                'The newest release is selected for you. Older versions exist for packs that are still being updated.',
            },
            bedrock: {
              yes: 'Yes, add Bedrock support',
              yesDescription:
                'Installs Geyser and Floodgate so Bedrock (mobile and console) players can join. Java players are unaffected.',
              no: 'Java only',
              noDescription:
                'Only the Java edition of Minecraft can connect. You can add Bedrock support later from the Mods page.',
              note: "Bedrock players connect on a separate port, shown on the server's connection details once it restarts. You can change or remove this any time from the Mods page.",
            },
            accounts: {
              premium: 'Premium accounts only',
              premiumDescription:
                'Every player is verified against Mojang. Skins, capes and usernames are guaranteed to be genuine. This is the safe default.',
              cracked: 'Allow cracked clients',
              crackedDescription:
                'Anyone can join with any username, without owning Minecraft. Choose this only if you know you need it.',
              crackedWarning:
                'Careful: with cracked clients allowed, anyone can connect using your username - including operators. Keep the whitelist on, or your server will be taken over.',
            },
            access: {
              private: 'Private - friends only',
              privateDescription:
                'Only the players you list can join. Turns the whitelist on and enforces it, so removing someone also disconnects them.',
              public: 'Public - anyone can join',
              publicDescription: 'No whitelist. Anyone who knows the address can connect.',
              publicWarning:
                'A public server will be found by scanners within hours. Expect uninvited visitors, and keep backups.',
            },
            players: {
              whitelist: 'Allowed players',
              whitelistHint:
                'Minecraft usernames, not e-mail addresses. You can add more from the Players page at any time.',
              operators: 'Operators',
              operatorsHint: 'Start with your own Minecraft username so you can run commands in game.',
              operatorsWarning:
                'Operators can change anything on the server, including granting themselves items and banning other players. Only add people you trust.',
              placeholder: 'Type a username and press Enter',
              invalid: 'Not a Minecraft name: {names}',
              tooMany: 'Up to {max} names.',
            },
            toast: {
              done: 'Your server is set up. The settings have been written to the server files.',
              doneRestart:
                'Your server is set up. The settings have been written to the server files. Restart the server so it picks them up.',
              doneInstalling:
                'Your server is set up. The server is installing now. Your whitelist and settings are applied automatically as soon as it is finished - it can take a few minutes.',
            },
            progress: {
              title: 'Setting up your server',
              waiting: 'Waiting for the server to finish installing…',
              software: 'Installing the server with the chosen software…',
              modpack: 'Installing the modpack…',
              ready: 'The chosen software is installed. Finish the setup and the rest is applied.',
              settings: 'Writing the settings and player lists…',
              bedrock: 'Setting up Bedrock players…',
              starting: 'Starting the server…',
              doneHeading: 'Your server is set up',
              done: 'The settings have been written to the server files.',
              failedHeading: 'Setup failed',
              failed: 'The setup stopped: {error}',
              problems: 'Not everything went in: {problems}',
              skipped:
                'Not added (no Minecraft account has the name, or Mojang did not answer), add them on the Players page: {names}',
            },
          },
        },
        fivem: {
          config: {
            title: 'Server configuration',
            subtitle: 'Edit {file} as a form, or as text. Both write the same file.',
            invalid:
              '{list}, row {row}: names can only use letters, numbers and . _ - : @ [ ]. Fix or remove the row, then save again.',
            unreachable: {
              title: 'The server cannot be reached',
              description: 'Its node is not answering. Try again in a minute.',
            },
            empty: {
              title: 'No server.cfg yet',
              description:
                'txAdmin has not set this server up yet, so there is no server.cfg to edit. Install a framework here, or open txAdmin from the console and finish its setup.',
              frameworks: 'Install a framework',
            },
            lists: {
              empty: 'None yet.',
              remove: 'Remove',
              showAll: 'Show all {count}',
            },
            toast: {
              saved: 'server.cfg saved. Restart the server to apply it.',
              noChanges: 'Nothing changed',
              restarting: 'Restarting',
            },
            button: {
              save: 'Save changes',
              editText: 'Edit as text',
              restart: 'Restart server',
            },
            restart: {
              title: 'Restart the server?',
              description:
                'FXServer reads server.cfg when it starts, so changes apply after a restart. Everyone online is disconnected.',
            },
            raw: {
              description: 'The whole file, for everything the form does not cover. Saving replaces it as written.',
            },
            locale: {
              none: 'Default (no locale)',
            },
            identity: {
              title: 'Identity',
              description: 'How your server appears in the FiveM server list and on its details page.',
              hostname: 'Hostname',
              hostnameDescription: 'Shown on the server details page after a player clicks into it.',
              projectName: 'Project name',
              projectNameDescription: 'Shown as the server name in the server list.',
              maxClients: 'Max players',
              maxClientsDescription: 'Slots reserved by the server.',
              projectDescription: 'Description',
              projectDescriptionDescription: 'Shown next to the server name in the server list.',
              locale: 'Locale',
              localeDescription: 'Used by the FiveM client for dates and numbers.',
              tags: 'Tags',
              tagsDescription: 'Press Enter or comma to add one. Tags help players find your server.',
              tagsPlaceholder: 'New tag',
              icon: 'Server icon',
              iconDescription:
                'A 96x96 PNG, as a path relative to the server data folder. Shown next to your server name.',
            },
            network: {
              title: 'Network & build',
              description: 'The address FXServer listens on, and the GTA V build players need.',
              endpoints: 'Address',
              noEndpoints: '{address} (txAdmin sets it)',
              endpointsDescription: "Managed by the panel. Your server's ports are on the Network page.",
              onesync: 'OneSync',
              onesyncValue: 'Managed by txAdmin',
              onesyncDescription:
                'Set it in txAdmin under Settings › FXServer. txAdmin comments out any onesync line in server.cfg.',
              gameBuild: 'Enforce game build',
              gameBuildDescription: 'Makes every player join on this GTA V build, so newer DLC content works.',
              gameBuildNone: 'Not enforced (players use their own build)',
            },
            database: {
              title: 'Database',
              description: 'Used by oxmysql and other resources that read mysql_connection_string.',
              use: 'Use one of your databases',
              useDescription: 'Fills the fields below from a database on the Databases page.',
              usePlaceholder: 'Choose a database',
              host: 'Host',
              port: 'Port',
              user: 'Username',
              name: 'Database',
              password: 'Password',
              format: 'Connection string format',
              formatDescription:
                'Keep URI unless your resources need key=value. key=value cannot hold a password with = or ; in it.',
            },
            keys: {
              title: 'License & API keys',
              description: 'Secrets that give the server access to FiveM, Steam and Tebex. Hidden until you show them.',
              license: 'FiveM license key',
              licenseDescription: 'Required. Get one for free at',
              steam: 'Steam Web API key',
              steamDescription: 'Only needed if your resources identify players by Steam.',
              tebex: 'Tebex secret',
              tebexDescription: 'Found in your Tebex dashboard under Game Servers.',
            },
            resources: {
              title: 'Resources',
              description: 'The ensure lines in server.cfg. A disabled resource is commented out, not removed.',
              name: 'Resource',
              enabled: 'Enabled',
              add: 'Add resource',
            },
            principals: {
              title: 'Group memberships',
              description: 'Each row is an add_principal line: a player identifier (or a group) joins a group.',
              child: 'Player or group',
              parent: 'Joins group',
              add: 'Add membership',
            },
            aces: {
              title: 'Access control',
              description: 'Each row is an add_ace line: allows or denies a group a command or object.',
              principal: 'Group',
              object: 'Command or object',
              access: 'Access',
              allow: 'allow',
              deny: 'deny',
              add: 'Add rule',
            },
          },
          players: {
            title: 'Players',
            subtitle: 'Live player list. Refreshes every {seconds} seconds.',
            refresh: 'Refresh',
            online: 'Online',
            offline: 'Offline',
            countSlots: '{count} / {slots} players',
            count: {
              none: 'No players',
            },
            search: 'Search by name, ID or identifier',
            unreachable: 'Server unreachable',
            unreachableDescription: 'The server may be offline or still starting up.',
            nobody: 'Nobody is online',
            nobodyDescription: 'Players show up here as soon as they join.',
            noMatch: 'No player matches',
            noMatchDescription: 'Try a name, a server ID or part of an identifier.',
            unnamed: 'Unnamed player',
            pingValue: '{ping} ms',
          },
          artifacts: {
            title: 'Artifacts',
            subtitle: "The FXServer build your server runs. Choose one, or let every start install Cfx's newest.",
            installed: {
              title: 'Installed',
              unreachable: 'Unknown (node not answering)',
              unknown: 'Unknown build',
              unknownDescription: 'Installed before the panel kept track. The next start records it.',
              since: 'Since {when}',
            },
            build: 'Build {build}',
            pending: 'Build {build} installs at the next start.',
            mode: {
              title: 'Updates',
              recommended: {
                label: 'Follow Recommended',
                description: 'Every start installs the build Cfx recommends, if it changed.',
              },
              latest: {
                label: 'Follow Latest',
                description:
                  "Every start installs Cfx's newest build, if it changed. Newest features, sometimes newest bugs.",
              },
              pin: {
                label: 'Stay on this build',
                description: 'Keep the installed build until you pick another one.',
              },
            },
            search: 'Search by build number',
            count: {
              none: 'No builds',
            },
            noMatch: 'No build matches that number.',
            cfxUnreachable: "Cfx's build list could not be loaded. Try again in a minute.",
            badge: {
              recommended: 'Recommended',
              latest: 'Latest',
              installed: 'Installed',
            },
            unsupported: 'Out of support',
            supportedUntil: 'Supported by Cfx until {date}',
            install: {
              title: 'Install build {build}?',
              button: 'Install',
              description:
                'Your server stays on this build until you choose another one. If it is running, it restarts now and installs the build; that takes a minute.',
            },
            toast: {
              restarting: 'The server is restarting to apply it now.',
              nextStart: 'It applies the next time the server starts.',
              build: 'Build {build} selected.',
              channel: 'Updates follow {channel}.',
            },
            channel: {
              recommended: 'Recommended',
              latest: 'Latest',
            },
            enhancedNote:
              "This server runs FiveM for GTAV Enhanced, which always runs Cfx's current build. Builds here are for FiveM (Legacy).",
            enhancedLink: 'Open FiveM for GTAV Enhanced',
            sourceNote:
              'Builds download straight from Cfx (runtime.fivem.net). {app} does not host or change them and is not affiliated with Rockstar Games or Cfx.re.',
          },
          enhanced: {
            nav: 'GTAV Enhanced',
            title: 'FiveM for GTAV Enhanced',
            subtitle: 'Run your server on the new GTAV Enhanced edition of FiveM, or switch back at any time.',
            earlyAccess:
              'FiveM for GTAV Enhanced is in early access at Cfx.re. Expect bugs and missing features, and test it before moving your community over.',
            unavailable:
              'FiveM for GTAV Enhanced is not available on {app} yet. Cfx.re has it in early access, and it does not run on our servers yet. Here is what will change once it does.',
            redm: 'This is a RedM server. There is no Enhanced edition of RedM.',
            edition: {
              legacy: 'FiveM (Legacy)',
              enhanced: 'FiveM for GTAV Enhanced',
            },
            runsLegacy: 'This server runs the normal FiveM server build.',
            runsEnhanced: 'This server runs the Enhanced server build.',
            runsEnhancedBuild: "This server runs Enhanced build {build}, and updates to Cfx's newest at every start.",
            pendingEnhanced: 'Switches to Enhanced at the next start.',
            pendingLegacy: 'Switches back to FiveM (Legacy) at the next start.',
            switchToEnhanced: 'Switch to Enhanced',
            switchToLegacy: 'Switch back to Legacy',
            confirmEnhanced: 'Switch to FiveM for GTAV Enhanced?',
            confirmEnhancedDescription:
              'Only players with the Enhanced client can join afterwards. Your server files, database and txAdmin data stay as they are. A running server restarts now.',
            confirmLegacy: 'Switch back to FiveM (Legacy)?',
            confirmLegacyDescription:
              'Players need the normal FiveM client again. Your server files stay as they are. A running server restarts now.',
            switchedEnhanced: 'Switched to Enhanced.',
            switchedLegacy: 'Switched back to FiveM (Legacy).',
            compatibility: 'What changes',
            facts: {
              client: {
                title: 'Players need the Enhanced client',
                description:
                  'Players must own GTA V Enhanced on PC and install the separate FiveM for GTAV Enhanced client from fivem.net. Legacy players cannot join an Enhanced server, and the other way round. There is no cross-play.',
              },
              scripts: {
                title: 'Scripts and resources',
                description:
                  'Lua, JavaScript and C# resources are compatible according to Cfx.re, and server.cfg, the database and txAdmin data stay untouched. ESX and QBCore are expected to work, but test your whole resource set before switching your live community.',
              },
              assets: {
                title: 'Assets, MLOs and vehicles',
                description:
                  'Most addon vehicles, MLOs and clothing load normally. Enhanced uses the newer GTA V renderer, so custom shaders, graphics packs and some texture packs may look different or need an update from their creator.',
              },
              network: {
                title: 'Networking and performance',
                description:
                  'Enhanced ships an overhauled OneSync with higher sync rates, faster entity streaming and room for more players. Voice chat uses a new VOIP system, so external voice resources may need updates.',
              },
              switching: {
                title: 'Switching back',
                description:
                  "You can switch back to FiveM (Legacy) at any time; your server files are kept either way. The Artifacts page only applies to Legacy: Enhanced always runs Cfx's current build (build {build} right now).",
              },
              txadmin: {
                title: 'txAdmin',
                description:
                  'txAdmin keeps working on Enhanced with the same login and settings. Enhanced brings its own, newer txAdmin, so it may look slightly different.',
              },
            },
          },
          frameworks: {
            nav: 'Frameworks',
            title: 'Framework installer',
            subtitle: 'Install a FiveM framework with one click. Your current server files are kept.',
            current:
              'txAdmin runs {folder} now. Installing puts the framework in a new folder and keeps this one as it is.',
            currentNone: 'txAdmin has not set this server up yet. Installing a framework does it for you.',
            unreachable: "The server's node is not answering. Try again in a minute.",
            indexUnreachable: "txAdmin's framework list could not be loaded. Try again in a minute.",
            by: 'by {author}',
            needsDatabase: 'Needs a database (one of your database slots).',
            noDatabase: 'Needs a database, and this server has no database slot left.',
            sourceNote:
              "These are txAdmin's official recipes. Every file comes straight from the framework's own GitHub; {app} does not host or change them.",
            install: {
              title: 'Install {recipe}',
              description:
                'Everything downloads into a new folder while your server keeps running, then the server restarts on it. Your current files stay in {folder}.',
              descriptionFresh: 'Everything downloads into a new folder, then the server restarts on it.',
              serverName: 'Server name',
              serverNameDescription:
                "Goes into the server's hostname. You can change it later under Server configuration.",
              license: 'FiveM license key',
              licenseDescription: 'From portal.cfx.re (free). Filled in from your current server.cfg when it has one.',
              database: 'Database',
              databaseDescription: 'The framework creates its tables here. A new one is the safe choice.',
              databaseNew: 'A new database',
              databaseExisting: 'Existing: {name}',
              button: 'Install',
            },
            progress: {
              installing: 'Installing {recipe}',
              stepOf: 'Step {step} of {total}',
              prepare: 'Preparing',
              config: 'Writing server.cfg',
              restart: 'Restarting the server on the new folder',
              database: 'Created database {name}',
              leave: 'You can leave this page; the install keeps going.',
              done: 'Installed into {folder}. The server is starting on it.',
              needsAdmin:
                "txAdmin starts the server once it has an admin: open the console, then open txAdmin on your server's second port and register with the PIN shown there.",
              previousKept: 'Your previous files are still in {folder}.',
              failed: 'The install stopped.',
              failedNote:
                'Nothing changed on your server: the new folder and the database it created were removed, and txAdmin still runs your previous files.',
              console: 'Open console',
              back: 'Back to frameworks',
            },
            toast: {
              done: '{recipe} is installed on {server}. It is in {folder}, and the server is starting on it.',
              failed: 'Installing {recipe} on {server} failed',
            },
          },
        },
        subdomains: {
          title: 'Subdomains',
          subtitle: '{current} of {max} used',
          button: {
            add: 'Create Subdomain',
            repair: 'Write Records Again',
            edit: 'Edit',
            delete: 'Delete',
          },
          limitReached: 'Subdomain limit reached',
          unavailable: {
            off: 'Subdomains are not set up on this panel.',
            no_domains: 'No domain is set up for subdomains yet.',
            no_address: 'This server has no address a subdomain could point at.',
            discord_link:
              "The server's owner must link their Discord account (Account › Discord Rewards) for subdomains.",
            discord_member: "The server's owner must join the Discord server for subdomains.",
          },
          table: {
            name: 'Name',
            status: 'Status',
            type: 'Type',
            deposit: 'Deposit',
            connect: 'Connect With',
          },
          depositTooltip: 'Refundable deposit. Automatically returned to your account if deleted.',
          copied: 'Subdomain copied to clipboard',
          connectionCopied: 'Connection command copied!',
          status: {
            processing: 'Processing ({minutes} min)',
            processingTooltip:
              'DNS propagation in progress. Changes typically take 1 to 3 minutes to be reachable worldwide.',
            active: 'Active',
            activeTooltip: 'Subdomain is active and propagated!',
          },
          type: {
            minecraft: 'Minecraft (SRV)',
            fivem: 'FiveM / RedM (SRV)',
            srv: '{service} (SRV)',
            standard: 'Standard ({type})',
          },
          empty: 'No Subdomains',
          create: {
            title: 'Create Subdomain',
            depositCaption: 'Token Deposit • Subdomain #{number}',
            shortCaption: 'Token Deposit • Short name (3 characters or fewer)', // plugged.host
            refundNote: '(refundable on deletion)',
            balance: 'Your Balance',
            name: 'Name',
            placeholder: 'e.g. play',
            domain: 'Domain',
            service: {
              minecraft:
                'Minecraft: Java Edition detected. Subdomain will route players directly to your port without typing :{port}.',
              fivem:
                'FiveM / RedM detected. Subdomain will configure Cfx.re SRV records so players can use "connect" without typing :{port}.',
              srv: 'It also gets an SRV record with the port, for game clients that look one up.',
              plain: 'Standard server. Subdomain will point directly to {address}.',
            },
            serverIp: 'server IP',
            nameLength: 'The name must be at least 2 characters.',
            nameFormat:
              'Subdomain may only contain lowercase letters, numbers, and hyphens (cannot start or end with a hyphen).',
            insufficient:
              'Insufficient tokens! This subdomain requires a deposit of {cost}, but your account only has {balance} tokens.',
            button: 'Create',
          },
          edit: {
            title: 'Edit Subdomain',
            button: 'Save changes',
          },
          delete: {
            title: 'Delete Subdomain',
            body: 'Delete {name}? Its DNS records are removed, and players can no longer join with it.',
            tokensBack: '{tokens} will go back to the server owner.',
          },
          // plugged.host: the person's own domains (docs/features/subdomains.md#custom-domains)
          custom: {
            title: 'Custom domains',
            subtitle: 'Use a domain you own for this server. Point it at the panel subdomain with a CNAME.',
            add: 'Add domain',
            domain: 'Domain',
            domainHint: 'A domain you own, such as play.example.com.',
            targetHint: 'Its CNAME points at {target}.',
            setup: 'Setup',
            setupTitle: 'Set up your domain',
            setupBody: 'Add these records at your DNS provider, then press Verify on {domain}.',
            cname: 'CNAME record',
            txt: 'TXT record',
            httpsNote:
              'The panel writes DNS only. For HTTPS, serve TLS on the server itself; the panel does not proxy HTTP traffic.',
            verify: 'Verify',
            verified: 'Active',
            pending: 'Waiting for DNS',
            deleteTitle: 'Delete custom domain',
            deleteBody: 'Delete {domain}? Your own DNS records stay as they are.',
            empty: 'No custom domains',
            emptyHint: 'Add a domain you own to use it for this server.',
            table: {
              domain: 'Domain',
              status: 'Status',
              target: 'Points at',
              created: 'Created',
            },
            toast: {
              added: '{domain} added. Add its records, then verify it.',
              verified: '{domain} is verified.',
              deleted: '{domain} deleted.',
            },
          },
          toast: {
            created: '{name} is set up. It can take a few minutes to reach every player.',
            saved: 'Saved',
            repaired: 'The records of {name} are written again.',
            deleted: 'Subdomain deleted.',
            deletedWithRefund: 'Subdomain deleted. {tokens} refunded to your balance.',
          },
        },
        devbox: {
          title: 'VS Code',
          description:
            'Open this server in VS Code: a private Linux box next to it with its files, a terminal and every extension.',
          hidden: "VS Code isn't offered on this server.",
          label: 'Devbox',
          locked: 'VS Code on the server is part of {plan}.',
          lockedShared: "This server's shared devbox needs a membership on the owner's account.",
          lockedHint:
            'A private Linux box next to this server: its files, a terminal, Python, Node, Java and every VS Code extension.',
          getPlan: 'Get {plan}',
          state: {
            none: 'Not created yet',
            stopped: 'Stopped',
            creating: 'Creating…',
            starting: 'Starting…',
            stopping: 'Stopping…',
            failed: 'Did not start',
            mount_missing: "Can't reach the server's files",
            ready: 'Running',
          },
          hint: {
            what: "A Linux box with this server's files at /server. It stops after {minutes} minutes without VS Code.",
            ready: '{address} · stops after {minutes} minutes without VS Code',
            creating: 'The first devbox on a node downloads its image, which can take a few minutes.',
            starting: 'Almost there.',
            stopping: 'Waiting for the node to confirm.',
            failed: 'Stop it and try again. If it keeps happening, tell support.',
            mount_missing:
              "This node isn't set up for devboxes yet. Support has been notified by the panel's health check.",
          },
          code: 'Connect code',
          codeHint: 'VS Code asks for it as the password. A new code every start.',
          copyCode: 'Copy code',
          ssh: 'SSH',
          sshHint: 'Host key {key} (VS Code asks you to trust it once)',
          copySsh: 'Copy SSH command',
          needsExtension: 'Needs the Remote - SSH extension.',
          button: {
            start: 'Start devbox',
            stop: 'Stop',
            vscode: 'Open in VS Code',
            browser: 'Open in browser',
            install: 'Install',
          },
          shared: {
            label: 'Shared',
            on: 'One devbox for you and your subusers',
            off: 'Everyone has their own devbox',
            hint: 'Shared: subusers with VS Code access use your devbox and your {plan}. Everyone in it sees the same files and logins.',
            share: 'Share',
            unshare: 'Stop sharing',
            confirmShare:
              "Share one devbox with your subusers? Personal devboxes on this server are deleted, and everyone in the shared one can see each other's files and logins.",
            confirmUnshare: 'Stop sharing? The shared devbox and everything in its home folder are deleted.',
            rightsLabel: 'Rights',
            rights: 'What ph in the shared devbox may do on the server:',
            right: {
              status: 'See its state and resources',
              logs: 'Read the console',
              console: 'Send console commands',
              power: 'Start, stop and restart it',
            },
          },
          toast: {
            saved: 'Saved.',
          },
        },
        activity: {
          title: 'Activity',
        },
        chat: {
          title: 'Chat',
          empty: 'No messages yet. Say hello.',
          emptyReadOnly: 'No messages yet.',
          placeholder: 'Write a message…',
          loadOlder: 'Load older messages',
          deletedUser: 'Deleted user',
          newMessages: 'New messages',
          readOnly: 'You can read this chat but not write in it.',
        },
      },
    },
  },
});

for (const [path, translations] of Object.entries(extensionTranslations ?? {})) {
  const identifier = path.split('/')[2];
  if (identifier === 'shared') continue;

  if (
    typeof translations === 'object' &&
    translations &&
    'default' in translations &&
    translations.default instanceof DefinedTranslations
  ) {
    translations.default.namespace = identifier.replaceAll('_', '.');
    baseTranslations.mergeFrom(translations.default);
  } else {
    console.error('Invalid frontend translations', identifier, translations);
  }
}

if (import.meta.env?.DEV) {
  console.debug('Initialized base translations', baseTranslations);
}

export default baseTranslations;
