import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import {
  BookOpen,
  CheckCircle2,
  ChevronRight,
  CircleHelp,
  Code2,
  Command,
  Download,
  Eye,
  Flag,
  LoaderCircle,
  Lock,
  Maximize2,
  Minimize2,
  Play,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
  Terminal,
  Trophy,
  Unlock,
} from "lucide-react";

import { useAuth } from "../../contexts/AuthContext";
import { supabase } from "../../lib/supabase";

type Tab = "hackquest" | "scoreboard" | "learning";

type Level = {
  id: number;
  title: string;
  difficulty: string;
  description: string;
  objective: string;
  hint: string;
};

type CommandResult = {
  output: string[];
  directory?: string;
  clear?: boolean;
  submitFlag?: string;
};

type OfficialProgress = {
  completed_levels?: number;
  points?: number;
};

type LeaderboardEntry = {
  rank: number;
  student_name: string;
  completed_levels: number;
  points: number;
  is_current_user: boolean;
};

const HOME = "/home/player";

const LEVELS: Level[] = [
  {
    id: 1,
    title: "The Hidden Key",
    difficulty: "Beginner",
    description: "Find the hidden key inside the level directory.",
    objective: "Discover the hidden .key file.",
    hint: "Some files are hidden from a normal directory listing.",
  },
  {
    id: 2,
    title: "The Search",
    difficulty: "Beginner",
    description: "Investigate 50 files and find the one containing the key.",
    objective: "Find the file containing HQ{...}.",
    hint: "Recursive searching and grep can help.",
  },
  {
    id: 3,
    title: "The Encoded Message",
    difficulty: "Intermediate",
    description: "Investigate a suspicious encoded message.",
    objective: "Decode message.txt to recover the key.",
    hint: "The base64 command can decode the message.",
  },
  {
    id: 4,
    title: "The Mystery File",
    difficulty: "Intermediate",
    description: "Investigate evidence with misleading filenames.",
    objective: "Identify the mystery file and recover its contents.",
    hint: "Try file and strings.",
  },
  {
    id: 5,
    title: "The Final Vault",
    difficulty: "Advanced",
    description:
      "Use your previous investigation skills to recover the final flag.",
    objective: "Investigate clues and recover the final flag.",
    hint: "Combine file, find and strings.",
  },
];

// These flags are in the browser practice file system.
// This is not a tamper-proof challenge environment.
const PRACTICE_FLAGS: Record<number, string> = {
  1: "HQ{level1_hidden_key}",
  2: "HQ{level2_search_master}",
  3: "HQ{level3_encoded_secret}",
  4: "HQ{level4_mistery_unlocked}",
  5: "HQ{hackquest_completed}",
};

function createGameFiles(): Record<string, string> {
  const files: Record<string, string> = {
    [`${HOME}/level1/README.txt`]: `========================================
           HACKQUEST - LEVEL 1
========================================

MISSION: THE HIDDEN KEY

A key has been hidden somewhere inside
this directory.

Your objective is to find it.

Useful Linux commands may help you.

========================================`,

    [`${HOME}/level1/notes.txt`]:
      "Nothing useful here...\n\nMaybe the key isn't visible.",

    [`${HOME}/level1/.key`]: PRACTICE_FLAGS[1],

    [`${HOME}/level2/README.txt`]: `========================================
           HACKQUEST - LEVEL 2
========================================

MISSION: THE SEARCH

Someone has scattered pieces of data
across this directory.

One of the files contains the key.

Find it.

The key format starts with:

HQ{

========================================`,

    [`${HOME}/level3/README.txt`]: `========================================
           HACKQUEST - LEVEL 3
========================================

MISSION: THE ENCODED MESSAGE

You discovered a suspicious message.

It doesn't look like a normal key.

Perhaps the message has been encoded.

Investigate the contents of:

message.txt

Your goal is to recover the key.

========================================`,

    [`${HOME}/level3/message.txt`]:
      "SFF7bGV2ZWwzX2VuY29kZWRfc2VjcmV0fQ==",

    [`${HOME}/level4/README.txt`]: `========================================
           HACKQUEST - LEVEL 4
========================================

MISSION: THE MYSTERY FILE

Something is wrong with the evidence.

Several files have been placed in the
evidence directory.

But filenames can be misleading.

Find the file that isn't what it claims
to be.

Useful commands:

    file
    strings

Recover the hidden key.

========================================`,

    [`${HOME}/level4/evidence/photo.jpg`]:
      "This is just a normal text file pretending to be an image.\nNothing useful here.",

    [`${HOME}/level4/evidence/report.txt`]:
      "Security incident report.\n\nNo key is stored in this report.",

    [`${HOME}/level4/evidence/backup.dat`]:
      "Backup information:\nSystem backup completed successfully.",

    [`${HOME}/level4/evidence/archive.bin`]:
      "Binary archive placeholder.\nNo useful information here.",

    [`${HOME}/level4/evidence/mystery`]: `SYSTEM EVIDENCE

The filename was intentionally removed.

Some information has been recovered:
${PRACTICE_FLAGS[4]}

END OF EVIDENCE`,

    [`${HOME}/level5/README.txt`]: `========================================
           HACKQUEST - LEVEL 5
========================================

MISSION: THE FINAL VAULT

You've reached the final challenge.

The final key has been protected by
multiple clues.

Don't expect the answer to be sitting
in the obvious place.

Investigate the clues carefully.

Useful commands from previous levels
may help you.

Your objective:

Recover the FINAL FLAG.

========================================`,

    [`${HOME}/level5/clues/clue1.txt`]: `CLUE 1

The vault isn't where you first look.

Search the entire level5 directory.

Look carefully at filenames.`,

    [`${HOME}/level5/clues/clue2.txt`]: `CLUE 2

Some files may not be what their names
suggest.

You already learned how to investigate
file types.

Remember the command:

file`,

    [`${HOME}/level5/clues/clue3.txt`]: `CLUE 3

The final evidence contains readable
information hidden among other data.

Remember what you learned in Level 4.

Try:

strings`,

    [`${HOME}/level5/archive/backup.dat`]: `ARCHIVE BACKUP

Old system backup.

No final flag is stored here.

Keep investigating.`,

    [`${HOME}/level5/final/readme.txt`]:
      "This is not the final flag.\nKeep looking.",

    [`${HOME}/level5/final/data.txt`]:
      "Nothing useful here.\nThe vault requires further investigation.",

    [`${HOME}/level5/final/vault`]: `========================================
HACKQUEST FINAL VAULT
========================================

SYSTEM STATUS: COMPROMISED

RECOVERED EVIDENCE:

${PRACTICE_FLAGS[5]}

========================================
END OF FINAL EVIDENCE
========================================`,
  };

  for (let index = 1; index <= 50; index += 1) {
    const fileNumber = String(index).padStart(2, "0");
    const path = `${HOME}/level2/data/file${fileNumber}.txt`;

    files[path] =
      index === 37
        ? `Congratulations, you found the hidden key:\n${PRACTICE_FLAGS[2]}`
        : "This file contains no useful key.";
  }

  return files;
}

const GAME_FILES = createGameFiles();

function tokenize(command: string): string[] {
  return (
    command.match(/"[^"]*"|'[^']*'|\S+/g)?.map((token) =>
      token.replace(/^['"]|['"]$/g, ""),
    ) ?? []
  );
}

function resolvePath(input: string, currentDirectory: string): string {
  let path = input.trim();

  if (!path || path === ".") return currentDirectory;
  if (path === "~") return HOME;
  if (path.startsWith("~/")) path = `${HOME}/${path.slice(2)}`;

  if (!path.startsWith("/")) {
    path = `${currentDirectory}/${path}`;
  }

  const parts: string[] = [];

  for (const part of path.split("/")) {
    if (!part || part === ".") continue;

    if (part === "..") {
      parts.pop();
    } else {
      parts.push(part);
    }
  }

  const normalized = `/${parts.join("/")}`;

  if (normalized !== HOME && !normalized.startsWith(`${HOME}/`)) {
    return HOME;
  }

  return normalized;
}

function isDirectory(path: string): boolean {
  if (path === HOME) return true;

  const prefix = `${path.replace(/\/$/, "")}/`;
  return Object.keys(GAME_FILES).some((file) => file.startsWith(prefix));
}

function hasAccess(path: string, completedLevels: number): boolean {
  const match = path.match(/\/level(\d+)(?:\/|$)/);
  if (!match) return true;

  return Number(match[1]) <= completedLevels + 1;
}

function listFilesInDirectory(path: string): string[] {
  const prefix = `${path.replace(/\/$/, "")}/`;
  return Object.keys(GAME_FILES).filter((file) => file.startsWith(prefix));
}

function getDirectoryEntries(path: string, showHidden: boolean): string[] {
  const prefix =
    path === HOME ? `${HOME}/` : `${path.replace(/\/$/, "")}/`;

  const entries = new Set<string>();

  Object.keys(GAME_FILES)
    .filter((file) => file.startsWith(prefix))
    .forEach((file) => {
      const remainder = file.slice(prefix.length);
      const firstPart = remainder.split("/")[0];

      if (!showHidden && firstPart.startsWith(".")) return;

      entries.add(remainder.includes("/") ? `${firstPart}/` : firstPart);
    });

  return Array.from(entries).sort((a, b) => a.localeCompare(b));
}

function wildcardToRegExp(pattern: string): RegExp {
  const escaped = pattern.replace(/[.+^${}()|[\]\\]/g, "\\$&");

  return new RegExp(
    `^${escaped.replace(/\*/g, ".*").replace(/\?/g, ".")}$`,
  );
}

function expandFileArgument(
  argument: string,
  currentDirectory: string,
): string[] {
  if (!argument.includes("*") && !argument.includes("?")) {
    return [resolvePath(argument, currentDirectory)];
  }

  const lastSlash = argument.lastIndexOf("/");
  const directoryArgument =
    lastSlash >= 0 ? argument.slice(0, lastSlash) || "/" : ".";
  const filePattern = argument.slice(lastSlash + 1);
  const directory = resolvePath(directoryArgument, currentDirectory);
  const matcher = wildcardToRegExp(filePattern);

  return listFilesInDirectory(directory).filter((file) => {
    const relative = file.slice(`${directory}/`.length);
    return !relative.includes("/") && matcher.test(relative);
  });
}

function decodeBase64(value: string): string {
  const decoded = atob(value.trim());

  try {
    return decodeURIComponent(
      Array.from(decoded)
        .map(
          (character) =>
            `%${character.charCodeAt(0).toString(16).padStart(2, "0")}`,
        )
        .join(""),
    );
  } catch {
    return decoded;
  }
}

function executeCommand(
  command: string,
  cwd: string,
  completedLevels: number,
): CommandResult {
  const tokens = tokenize(command);
  const cmd = tokens[0]?.toLowerCase();
  const args = tokens.slice(1);

  const fail = (message: string): CommandResult => ({ output: [message] });
  const resolveFile = (input: string) => resolvePath(input, cwd);
  const checkAccess = (path: string) => hasAccess(path, completedLevels);

  if (!cmd) return { output: [] };

  if (cmd === "help") {
    return {
      output: [
        "Available commands:",
        "",
        "  pwd                         Show current directory",
        "  whoami                      Show current user",
        "  uname                       Show simulated system information",
        "  ls -la                      List files, including hidden files",
        "  cd <directory>              Change directory",
        "  cat <file>                  Read a file",
        "  find . -name <pattern>      Search for files",
        '  grep -R "text" .            Search file contents recursively',
        "  base64 -d <file>            Decode a Base64 file",
        "  file <file>                 Identify file type",
        "  strings <file>              Extract readable strings",
        "  tree                        Show directory structure",
        "  history                     Show command history status",
        "  clear                       Clear terminal",
        "",
        "CampusFlow competition command:",
        "  submit <flag>               Submit the current level flag",
        "",
        "Tip: use 'ls -la' to reveal hidden files.",
        "Pipes, scripts, sudo and arbitrary shell commands are not supported.",
      ],
    };
  }

  if (cmd === "clear") return { output: [], clear: true };
  if (cmd === "whoami") return { output: ["player"] };
  if (cmd === "pwd") return { output: [cwd] };

  if (cmd === "uname") {
    return { output: ["Linux hackquest 6.0.0 browser-practice"] };
  }

  if (cmd === "submit") {
    const levelMatch = cwd.match(/\/level(\d+)$/);
    const currentLevel = levelMatch ? Number(levelMatch[1]) : 0;
    const submittedFlag = args[0];

    if (!currentLevel || currentLevel > 5) {
      return fail("Navigate to a level directory before submitting a flag.");
    }

    if (currentLevel > completedLevels + 1) {
      return fail("Complete the previous level before submitting this one.");
    }

    if (!submittedFlag) return fail("Usage: submit <flag>");

    if (currentLevel <= completedLevels) {
      return fail("This level has already been completed.");
    }

    return {
      output: ["Sending flag to the CampusFlow competition server..."],
      submitFlag: submittedFlag,
    };
  }

  if (cmd === "cd") {
    const target = resolvePath(args[0] ?? HOME, cwd);

    if (!checkAccess(target)) {
      return fail("Permission denied: complete the previous level first.");
    }

    if (!isDirectory(target)) {
      return fail(`cd: ${args[0] ?? target}: No such directory`);
    }

    return { output: [], directory: target };
  }

  if (cmd === "ls") {
    const showHidden = args.some((argument) => argument.includes("a"));
    const targetArgument = args.find((argument) => !argument.startsWith("-"));
    const target = resolveFile(targetArgument ?? ".");

    if (!checkAccess(target)) {
      return fail("Permission denied: this level is locked.");
    }

    if (GAME_FILES[target] !== undefined) {
      return fail(`ls: ${target}: Not a directory`);
    }

    if (!isDirectory(target)) {
      return fail(
        `ls: cannot access '${targetArgument ?? "."}': No such directory`,
      );
    }

    const entries = getDirectoryEntries(target, showHidden);

    return { output: entries.length ? entries : ["Directory is empty."] };
  }

  if (cmd === "cat") {
    if (!args.length) return fail("Usage: cat <filename>");

    const output: string[] = [];

    for (const argument of args) {
      const paths = expandFileArgument(argument, cwd);

      if (!paths.length) {
        output.push(`cat: ${argument}: No such file or directory`);
        continue;
      }

      for (const path of paths) {
        if (!checkAccess(path)) {
          output.push(`cat: ${argument}: Permission denied`);
        } else if (GAME_FILES[path] !== undefined) {
          output.push(GAME_FILES[path]);
        } else {
          output.push(`cat: ${argument}: No such file or directory`);
        }
      }
    }

    return { output };
  }

  if (cmd === "find") {
    const nameIndex = args.indexOf("-name");
    const pattern = nameIndex >= 0 ? args[nameIndex + 1] : undefined;

    const targetArgument =
      args.find(
        (argument, index) =>
          !argument.startsWith("-") && index !== nameIndex + 1,
      ) ?? ".";

    const target = resolveFile(targetArgument);

    if (!checkAccess(target)) {
      return fail("Permission denied: this level is locked.");
    }

    if (!isDirectory(target)) {
      return fail(`find: '${targetArgument}': No such directory`);
    }

    const matcher = pattern ? wildcardToRegExp(pattern) : null;

    const found = listFilesInDirectory(target)
      .filter(
        (file) =>
          !matcher || matcher.test(file.split("/").pop() ?? ""),
      )
      .map((file) => {
        const relative = file.slice(target.length);

        return targetArgument === "."
          ? `.${relative}`
          : `${targetArgument.replace(/\/$/, "")}${relative}`;
      });

    return { output: found.length ? found : ["No matching files found."] };
  }

  if (cmd === "grep") {
    const recursive = args.includes("-R") || args.includes("-r");
    const ignoreCase = args.includes("-i");

    const searchArguments = args.filter(
      (argument) => !["-R", "-r", "-n", "-i"].includes(argument),
    );

    const needle = searchArguments[0];
    const targetArgument = searchArguments[1] ?? ".";

    if (!needle) return fail('Usage: grep -R "text" .');

    const expandedTargets = expandFileArgument(targetArgument, cwd);
    let filesToSearch: string[] = [];

    if (targetArgument.includes("*") || targetArgument.includes("?")) {
      filesToSearch = expandedTargets;
    } else {
      const target = expandedTargets[0] ?? resolveFile(targetArgument);

      if (!checkAccess(target)) {
        return fail("Permission denied: this level is locked.");
      }

      if (GAME_FILES[target] !== undefined) {
        filesToSearch = [target];
      } else if (isDirectory(target)) {
        filesToSearch = listFilesInDirectory(target);

        if (!recursive) {
          filesToSearch = filesToSearch.filter(
            (file) => !file.slice(`${target}/`.length).includes("/"),
          );
        }
      }
    }

    const matches: string[] = [];

    for (const file of filesToSearch) {
      if (!checkAccess(file)) continue;

      const content = GAME_FILES[file];
      if (content === undefined) continue;

      content.split("\n").forEach((line, index) => {
        const sourceLine = ignoreCase ? line.toLowerCase() : line;
        const searchText = ignoreCase ? needle.toLowerCase() : needle;

        if (sourceLine.includes(searchText)) {
          matches.push(`${file}:${index + 1}:${line}`);
        }
      });
    }

    return { output: matches.length ? matches : ["No matches found."] };
  }

  if (cmd === "base64") {
    const decode = args.includes("-d") || args.includes("--decode");
    const targetArgument = args[args.length - 1];

    if (!decode || !targetArgument) {
      return fail("Usage: base64 -d <filename>");
    }

    const path = resolveFile(targetArgument);

    if (!checkAccess(path)) {
      return fail("Permission denied: this level is locked.");
    }

    const content = GAME_FILES[path];

    if (content === undefined) {
      return fail(`base64: ${targetArgument}: No such file or directory`);
    }

    try {
      return { output: [decodeBase64(content)] };
    } catch {
      return fail("base64: invalid input");
    }
  }

  if (cmd === "file" || cmd === "strings") {
    if (!args.length) return fail(`Usage: ${cmd} <filename>`);

    const results: string[] = [];

    for (const argument of args) {
      const paths = expandFileArgument(argument, cwd);

      if (!paths.length) {
        results.push(`${argument}: No such file or directory`);
        continue;
      }

      for (const path of paths) {
        if (!checkAccess(path)) {
          results.push(`${argument}: Permission denied`);
          continue;
        }

        const content = GAME_FILES[path];

        if (content === undefined) {
          results.push(`${argument}: No such file or directory`);
          continue;
        }

        if (cmd === "file") {
          const filename = path.split("/").pop() ?? argument;

          const type =
            filename.endsWith(".jpg") ||
            filename.endsWith(".bin") ||
            filename.endsWith(".dat")
              ? "ASCII text (misleading file extension)"
              : "ASCII text";

          results.push(`${argument}: ${type}`);
        } else {
          results.push(
            ...content.split("\n").filter((line) => /[a-zA-Z0-9]/.test(line)),
          );
        }
      }
    }

    return { output: results };
  }

  if (cmd === "tree") {
    const files = listFilesInDirectory(cwd).map((file) =>
      file.slice(cwd.length + 1),
    );

    const folders = new Set<string>();

    for (const file of files) {
      const parts = file.split("/");

      for (let index = 1; index < parts.length; index += 1) {
        folders.add(`${parts.slice(0, index).join("/")}/`);
      }
    }

    return {
      output: [
        `${cwd.split("/").pop() ?? "player"}/`,
        ...Array.from(folders).sort().map((folder) => `  ${folder}`),
        ...files.map((file) => `  ${file}`),
      ],
    };
  }

  if (cmd === "history") {
    return fail("Command history is not available in this practice terminal.");
  }

  return fail(
    `bash: ${cmd}: command not found. Type 'help' to see supported commands.`,
  );
}

export default function CybersecurityAcademy() {
  const { user, profile, loading: authLoading } = useAuth();

  const isEligibleStudent =
    Boolean(user) &&
    profile?.role === "student" &&
    profile.account_status === "active";

  const [activeTab, setActiveTab] = useState<Tab>("hackquest");
  const [completedLevels, setCompletedLevels] = useState(0);
  const [activeLevel, setActiveLevel] = useState(1);
  const [cwd, setCwd] = useState(`${HOME}/level1`);
  const [command, setCommand] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const [progressLoading, setProgressLoading] = useState(true);
  const [progressRefreshing, setProgressRefreshing] = useState(false);
  const [progressError, setProgressError] = useState("");

  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [leaderboardLoading, setLeaderboardLoading] = useState(false);
  const [leaderboardError, setLeaderboardError] = useState("");

  const [certificateDownloading, setCertificateDownloading] = useState(false);
  const [certificateDownloadError, setCertificateDownloadError] = useState("");
  const [certificatePreviewBlob, setCertificatePreviewBlob] =
    useState<Blob | null>(null);
  const [certificatePreviewUrl, setCertificatePreviewUrl] =
    useState<string | null>(null);

  const [output, setOutput] = useState<string[]>([
    "╔══════════════════════════════════════╗",
    "║       HACKQUEST PRACTICE TERMINAL    ║",
    "╚══════════════════════════════════════╝",
    "",
    "Welcome, player.",
    "Five missions. One journey.",
    "",
    "Type 'help' to see supported commands.",
    "Start by running: cat README.txt",
    "",
  ]);

  const terminalRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const progressRequestRef = useRef(false);

  // Release the temporary PDF URL when the preview URL changes or closes.
  useEffect(() => {
    if (!certificatePreviewUrl) return;

    return () => {
      URL.revokeObjectURL(certificatePreviewUrl);
    };
  }, [certificatePreviewUrl]);

  // Lock background scrolling only while the certificate dialog is open.
  useEffect(() => {
    if (!certificatePreviewBlob) return;

    const previousBodyOverflow = document.body.style.overflow;
    const previousHtmlOverflow = document.documentElement.style.overflow;

    document.body.style.overflow = "hidden";
    document.documentElement.style.overflow = "hidden";

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setCertificatePreviewBlob(null);
        setCertificatePreviewUrl(null);
      }
    };

    window.addEventListener("keydown", handleEscape);

    return () => {
      document.body.style.overflow = previousBodyOverflow;
      document.documentElement.style.overflow = previousHtmlOverflow;
      window.removeEventListener("keydown", handleEscape);
    };
  }, [certificatePreviewBlob]);

  // Fullscreen mode uses CSS fixed positioning.
  // No visualViewport listeners, resize listeners, or keyboard-driven
  // JavaScript height calculations are used.
  useEffect(() => {
    if (!isFullscreen) return;

    const previousBodyOverflow = document.body.style.overflow;
    const previousHtmlOverflow = document.documentElement.style.overflow;

    document.body.style.overflow = "hidden";
    document.documentElement.style.overflow = "hidden";

    return () => {
      document.body.style.overflow = previousBodyOverflow;
      document.documentElement.style.overflow = previousHtmlOverflow;
    };
  }, [isFullscreen]);

  // Fetch official progress from Supabase.
  // This function is called on initial load and only when the user
  // explicitly requests refresh or submits a flag.
  const refreshOfficialProgress = useCallback(async () => {
    if (progressRequestRef.current) return;

    if (
      !user ||
      profile?.role !== "student" ||
      profile.account_status !== "active"
    ) {
      setCompletedLevels(0);
      setActiveLevel(1);
      setCwd(`${HOME}/level1`);
      setProgressLoading(false);
      setProgressRefreshing(false);
      setProgressError("");
      return;
    }

    progressRequestRef.current = true;
    setProgressRefreshing(true);
    setProgressError("");

    try {
      const { data, error } = await supabase.rpc(
        "get_my_hackquest_progress",
      );

      if (error) {
        setProgressError(error.message);
        return;
      }

      const progress = data as OfficialProgress | null;
      const completed = Number(progress?.completed_levels ?? 0);

      if (
        !Number.isInteger(completed) ||
        completed < 0 ||
        completed > 5
      ) {
        setProgressError("The server returned an invalid progress value.");
        return;
      }

      setCompletedLevels(completed);

      const nextLevel = Math.min(5, completed + 1);

      setActiveLevel(nextLevel);
      setCwd(`${HOME}/level${nextLevel}`);
    } catch {
      setProgressError("Could not load official progress from Supabase.");
    } finally {
      progressRequestRef.current = false;
      setProgressLoading(false);
      setProgressRefreshing(false);
    }
  }, [user, profile]);

  // One initial fetch after authentication is ready.
  useEffect(() => {
    if (authLoading) return;

    void refreshOfficialProgress();
  }, [authLoading, refreshOfficialProgress]);

  const fetchLeaderboard = useCallback(async () => {
    if (
      !user ||
      profile?.role !== "student" ||
      profile.account_status !== "active"
    ) {
      setLeaderboard([]);
      setLeaderboardError(
        "Sign in with an active student account to view the scoreboard.",
      );
      return;
    }

    setLeaderboardLoading(true);
    setLeaderboardError("");

    try {
      const { data, error } = await supabase.rpc(
        "get_hackquest_leaderboard_v2",
      );

      if (error) {
        setLeaderboardError(error.message);
        return;
      }

      const rows = Array.isArray(data)
        ? (data as LeaderboardEntry[])
        : [];

      setLeaderboard(rows);
    } catch {
      setLeaderboardError("Could not contact the competition server.");
    } finally {
      setLeaderboardLoading(false);
    }
  }, [user, profile]);

  // Load the scoreboard when the user opens its tab.
  useEffect(() => {
    if (activeTab !== "scoreboard" || authLoading) return;

    void fetchLeaderboard();
  }, [activeTab, authLoading, fetchLeaderboard]);

  // Do not scroll or focus the terminal when its output or viewport changes.
  // This prevents the terminal from stealing focus from the mobile keyboard.

  const score = completedLevels * 100;
  const progressPercent = (completedLevels / 5) * 100;

  const studentName = profile
    ? [
        profile.first_name,
        profile.middle_name,
        profile.last_name,
      ]
        .filter((part) => part?.trim())
        .join(" ")
        .trim() || "Student"
    : "Student";

  const certificateUnlocked =
    isEligibleStudent &&
    !progressLoading &&
    !progressError &&
    completedLevels === 5;

  async function previewHackQuestCertificate() {
    if (!certificateUnlocked || certificateDownloading) return;

    setCertificateDownloading(true);
    setCertificateDownloadError("");
    setCertificatePreviewBlob(null);
    setCertificatePreviewUrl(null);

    try {
      const {
        data: { session },
        error: sessionError,
      } = await supabase.auth.getSession();

      if (sessionError || !session?.access_token) {
        throw new Error(
          "Your session has expired. Please sign in again.",
        );
      }

      const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
      const publishableKey =
        import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;

      if (!supabaseUrl || !publishableKey) {
        throw new Error("CampusFlow Supabase configuration is missing.");
      }

      const response = await fetch(
        `${supabaseUrl}/functions/v1/download-hackquest-certificate`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${session.access_token}`,
            apikey: publishableKey,
            "Content-Type": "application/json",
            Accept: "application/pdf",
          },
          body: JSON.stringify({}),
        },
      );

      if (!response.ok) {
        let message = `Certificate request failed (${response.status}).`;

        try {
          const payload = (await response.json()) as {
            error?: string;
          };

          if (payload.error) message = payload.error;
        } catch {
          // Keep the generic HTTP error if the response is not JSON.
        }

        throw new Error(message);
      }

      const contentType =
        response.headers.get("content-type")?.toLowerCase() ?? "";

      if (!contentType.includes("application/pdf")) {
        throw new Error(
          "The certificate service did not return a PDF file.",
        );
      }

      const pdfBlob = await response.blob();

      if (pdfBlob.size === 0 || pdfBlob.type !== "application/pdf") {
        throw new Error(
          "The generated certificate PDF is empty or invalid.",
        );
      }

      setCertificatePreviewBlob(pdfBlob);
      setCertificatePreviewUrl(URL.createObjectURL(pdfBlob));
    } catch (error) {
      setCertificateDownloadError(
        error instanceof Error
          ? error.message
          : "Unable to generate your certificate. Please try again.",
      );
    } finally {
      setCertificateDownloading(false);
    }
  }

  const closeCertificatePreview = useCallback(() => {
    setCertificatePreviewBlob(null);
    setCertificatePreviewUrl(null);
  }, []);

  async function downloadPreviewedCertificate() {
    if (!certificatePreviewBlob) return;

    const filename = "CampusFlow-HackQuest-Certificate.pdf";

    const pdfFile = new File(
      [certificatePreviewBlob],
      filename,
      { type: "application/pdf" },
    );

    const isMobile =
      /Android|iPhone|iPad|iPod/i.test(navigator.userAgent) ||
      (navigator.platform === "MacIntel" &&
        navigator.maxTouchPoints > 1);

    const fileShareNavigator = navigator as unknown as {
      canShare?: (data: { files: File[] }) => boolean;
      share?: (data: {
        files: File[];
        title: string;
        text: string;
      }) => Promise<void>;
    };

    if (
      isMobile &&
      typeof fileShareNavigator.share === "function" &&
      typeof fileShareNavigator.canShare === "function"
    ) {
      try {
        if (fileShareNavigator.canShare({ files: [pdfFile] })) {
          await fileShareNavigator.share({
            files: [pdfFile],
            title: "CampusFlow HackQuest Certificate",
            text: "My HackQuest Certificate of Achievement",
          });

          return;
        }
      } catch (error) {
        if (error instanceof Error && error.name === "AbortError") {
          return;
        }

        console.warn(
          "Native PDF sharing failed; using browser download.",
          error,
        );
      }
    }

    const objectUrl = URL.createObjectURL(certificatePreviewBlob);
    const downloadLink = document.createElement("a");

    downloadLink.href = objectUrl;
    downloadLink.download = filename;
    downloadLink.style.display = "none";

    document.body.appendChild(downloadLink);
    downloadLink.click();
    downloadLink.remove();

    window.setTimeout(() => URL.revokeObjectURL(objectUrl), 60000);
  }
  async function runCommand(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (
      progressLoading ||
      isSubmitting ||
      !isEligibleStudent
    ) {
      return;
    }

    const typed = command.trim();
    if (!typed) return;

    const result = executeCommand(typed, cwd, completedLevels);

    if (result.clear) {
      setOutput([]);
      setCommand("");
      return;
    }

    const prompt =
      `player@hackquest:${cwd.replace(HOME, "~")}$ ${typed}`;

    setCommand("");
    setOutput((previous) => [
      ...previous,
      prompt,
      ...result.output,
      "",
    ]);

    if (result.submitFlag) {
      const levelMatch = cwd.match(/\/level(\d+)$/);
      const currentLevel = levelMatch ? Number(levelMatch[1]) : 0;

      if (!currentLevel || currentLevel > 5) {
        setOutput((previous) => [
          ...previous,
          "Submission failed: Invalid level directory.",
          "",
        ]);
        return;
      }

      setIsSubmitting(true);

      try {
        const { data, error } = await supabase.rpc(
          "submit_hackquest_flag",
          {
            p_level: currentLevel,
            p_flag: result.submitFlag,
          },
        );

        if (error) {
          setOutput((previous) => [
            ...previous,
            `Submission rejected: ${error.message}`,
            "Check the flag and make sure you are signed in with an active student account.",
            "",
          ]);
          return;
        }

        const progress = data as OfficialProgress | null;
        const serverCompleted = Number(progress?.completed_levels);
        const serverPoints = Number(progress?.points);

        if (
          !Number.isInteger(serverCompleted) ||
          serverCompleted < 0 ||
          serverCompleted > 5 ||
          !Number.isFinite(serverPoints)
        ) {
          setOutput((previous) => [
            ...previous,
            "Submission failed: Invalid response from the competition server.",
            "",
          ]);
          return;
        }

        setCompletedLevels(serverCompleted);

        const nextLevel = Math.min(5, serverCompleted + 1);

        setActiveLevel(nextLevel);
        setCwd(`${HOME}/level${nextLevel}`);
        setProgressError("");

        setOutput((previous) => [
          ...previous,
          "----------------------------------------",
          `LEVEL ${currentLevel} ACCEPTED!`,
          "Official competition score updated.",
          `Total points: ${serverPoints}`,
          serverCompleted === 5
            ? "Congratulations! You completed HackQuest."
            : `Level ${nextLevel} is now unlocked.`,
          "----------------------------------------",
          "",
        ]);

        // Refresh official progress and leaderboard after acceptance.
        void refreshOfficialProgress();
        void fetchLeaderboard();
      } catch {
        setOutput((previous) => [
          ...previous,
          "Submission failed because the server could not be reached.",
          "Please try again.",
          "",
        ]);
      } finally {
        setIsSubmitting(false);
      }

      return;
    }

    if (result.directory) {
      setCwd(result.directory);

      const levelMatch = result.directory.match(/\/level(\d+)$/);

      if (levelMatch) {
        setActiveLevel(Number(levelMatch[1]));
      }
    }

    // Keep the command field ready without scrolling the page.
    requestAnimationFrame(() => {
      inputRef.current?.focus({ preventScroll: true });
    });
  }

  function selectLevel(level: number) {
    if (progressLoading || level > completedLevels + 1) return;

    setActiveLevel(level);
    setCwd(`${HOME}/level${level}`);

    setOutput([
      `HACKQUEST — LEVEL ${level}`,
      LEVELS[level - 1].title.toUpperCase(),
      "",
      "Type 'cat README.txt' to read the mission.",
      "",
    ]);

    requestAnimationFrame(() => {
      inputRef.current?.focus({ preventScroll: true });
    });
  }

  function resetTerminal() {
    setCwd(`${HOME}/level${activeLevel}`);

    setOutput([
      "HACKQUEST PRACTICE TERMINAL",
      `LEVEL ${activeLevel} — ${LEVELS[activeLevel - 1].title}`,
      "",
      "Terminal view reset.",
      "Type 'help' for supported commands.",
      "",
    ]);

    setCommand("");
  }

  function toggleFullscreen() {
    setIsFullscreen((previous) => !previous);
  }

  // Explicit refresh action: fetch official progress from the server.
  async function handleManualRefresh() {
    await refreshOfficialProgress();

    if (activeTab === "scoreboard") {
      await fetchLeaderboard();
    }
  }

  const tabClass = (tab: Tab) =>
    `inline-flex items-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold transition ${
      activeTab === tab
        ? "bg-slate-900 text-white dark:bg-emerald-500 dark:text-slate-950"
        : "text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
    }`;

  return (
    <div className="min-h-full space-y-6 p-4 md:p-6">
      {/* HEADER */}
    <div className="relative overflow-hidden rounded-2xl border border-slate-200 bg-gradient-to-br from-slate-950 via-slate-900 to-emerald-950 p-6 text-white shadow-sm dark:border-slate-800 md:p-8">
  <div className="absolute -right-10 -top-16 h-56 w-56 rounded-full bg-emerald-400/10 blur-3xl" />

  <div className="relative z-10 flex flex-col gap-5 md:flex-row md:items-center md:justify-between">
    <div>
      <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-emerald-400/20 bg-emerald-400/10 px-3 py-1 text-xs font-semibold tracking-wide text-emerald-300">
        <ShieldCheck size={14} />
        CAMPUSFLOW CYBERSECURITY ACADEMY
      </div>

      <h1 className="text-3xl font-bold tracking-tight md:text-4xl">
        Learn. Explore. Defend.
      </h1>

      <p className="mt-2 max-w-xl text-sm leading-6 text-slate-300">
        Practice Linux fundamentals and cybersecurity investigation
        through the five HackQuest missions.
      </p>
    </div>

    <div className="flex items-center gap-3 rounded-xl border border-white/10 bg-white/5 p-4">
      <div className="rounded-lg bg-emerald-400/15 p-3 text-emerald-300">
        <Trophy size={25} />
      </div>

      <div>
        <p className="text-xs text-slate-400">
          Official competition points
        </p>
        <p className="text-2xl font-bold">{score}</p>
        <p className="text-xs text-slate-400">
          {completedLevels}/5 levels completed
        </p>
      </div>
    </div>
  </div>
</div>
      {/* PROGRESS */}
      <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
        <div className="mb-3 flex items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
              Your HackQuest progress
            </h2>

            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Complete missions to unlock the next level.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-sm font-bold text-emerald-600 dark:text-emerald-400">
              {progressLoading
                ? "Loading…"
                : `${Math.round(progressPercent)}%`}
            </span>

            <button
              type="button"
              onClick={() => void handleManualRefresh()}
              disabled={progressLoading || progressRefreshing}
              title="Refresh official progress"
              aria-label="Refresh official progress"
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-600 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              <RefreshCw
                size={15}
                className={progressRefreshing ? "animate-spin" : ""}
              />
            </button>
          </div>
        </div>

        <div className="h-2 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
          <div
            className="h-full rounded-full bg-emerald-500 transition-all"
            style={{ width: `${progressPercent}%` }}
          />
        </div>

        {progressError && (
          <p className="mt-3 text-xs text-red-600 dark:text-red-400">
            {progressError}
          </p>
        )}
      </div>

      {/* COMPLETION CERTIFICATE */}
      <section
        aria-live="polite"
        className={`rounded-xl border p-4 sm:p-5 ${
          certificateUnlocked
            ? "border-emerald-200 bg-emerald-50 dark:border-emerald-900/50 dark:bg-emerald-950/20"
            : "border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900"
        }`}
      >
        <div className="flex items-start gap-3">
          <div
            className={`rounded-lg p-3 ${
              certificateUnlocked
                ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/50 dark:text-emerald-300"
                : "bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400"
            }`}
          >
            {certificateUnlocked ? (
              <Trophy size={21} />
            ) : (
              <Lock size={21} />
            )}
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-semibold text-slate-900 dark:text-white">
                HackQuest certificate of completion
              </h2>

              <span
                className={`rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide ${
                  certificateUnlocked
                    ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/60 dark:text-emerald-200"
                    : "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300"
                }`}
              >
                {progressLoading
                  ? "Checking progress"
                  : certificateUnlocked
                    ? "Unlocked"
                    : "Locked"}
              </span>
            </div>

            {certificateUnlocked ? (
              <>
                <p className="mt-2 text-sm leading-6 text-emerald-900 dark:text-emerald-200">
                  All five HackQuest levels are recorded as complete for
                  this signed-in student account.
                </p>

                <p className="mt-2 text-sm text-slate-700 dark:text-slate-200">
                  Certificate recipient: <strong>{studentName}</strong>
                </p>

                <p className="mt-2 text-xs leading-5 text-slate-600 dark:text-slate-400">
                  Your certificate is generated by CampusFlow as a PDF.
                  The server uses your authenticated account and the full
                  name saved in your CampusFlow profile. You cannot enter
                  or request another student’s name.
                </p>

                <button
                  type="button"
                  onClick={() => void previewHackQuestCertificate()}
                  disabled={certificateDownloading || !certificateUnlocked}
                  className="mt-4 inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {certificateDownloading ? (
                    <LoaderCircle size={17} className="animate-spin" />
                  ) : (
                    <Eye size={17} />
                  )}

                  {certificateDownloading
                    ? "Generating preview…"
                    : "Preview certificate"}
                </button>

                {certificateDownloadError && (
                  <p
                    role="alert"
                    className="mt-3 text-xs font-medium text-red-600 dark:text-red-400"
                  >
                    {certificateDownloadError}
                  </p>
                )}
              </>
            ) : (
              <>
                <p className="mt-2 text-sm leading-6 text-slate-600 dark:text-slate-300">
                  Complete all five HackQuest levels to unlock your
                  personalized certificate.
                </p>

                <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
                  Current progress:{" "}
                  {progressLoading
                    ? "Checking with server…"
                    : `${completedLevels}/5 levels`}
                  . The certificate stays locked until Supabase confirms
                  5/5 completion for your signed-in account.
                </p>
              </>
            )}
          </div>
        </div>
      </section>

      {/* TABS */}
      <div className="flex flex-wrap gap-2 rounded-xl border border-slate-200 bg-white p-2 dark:border-slate-800 dark:bg-slate-900">
        <button
          type="button"
          onClick={() => setActiveTab("hackquest")}
          className={tabClass("hackquest")}
        >
          <Terminal size={17} />
          HackQuest
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("scoreboard")}
          className={tabClass("scoreboard")}
        >
          <Trophy size={17} />
          Scoreboard
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("learning")}
          className={tabClass("learning")}
        >
          <BookOpen size={17} />
          Learning
        </button>
      </div>

      {/* HACKQUEST */}
      {activeTab === "hackquest" && (
        <div className="space-y-4">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                HackQuest missions
              </h2>

              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                Five levels from your original HackQuest game.
              </p>
            </div>

            <span className="inline-flex w-fit items-center gap-2 rounded-full border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-700 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-300">
              <CircleHelp size={14} />
              Browser practice environment
            </span>
          </div>

          {!authLoading && !isEligibleStudent && (
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900 dark:border-amber-900/50 dark:bg-amber-950/20 dark:text-amber-200">
              Sign in with an active student account to submit official
              competition flags.
            </div>
          )}

          <div className="grid gap-4 lg:grid-cols-[260px_minmax(0,1fr)]">
            {/* LEVEL LIST */}
            <div className="space-y-2">
              {LEVELS.map((level) => {
                const isComplete = level.id <= completedLevels;
                const isLocked =
                  level.id > completedLevels + 1 || progressLoading;
                const isActive = activeLevel === level.id;

                return (
                  <button
                    key={level.id}
                    type="button"
                    disabled={isLocked}
                    onClick={() => selectLevel(level.id)}
                    className={`w-full rounded-xl border p-3 text-left transition ${
                      isActive
                        ? "border-emerald-500 bg-emerald-50 ring-1 ring-emerald-500 dark:bg-emerald-950/30"
                        : "border-slate-200 bg-white hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900"
                    } ${isLocked ? "cursor-not-allowed opacity-50" : ""}`}
                  >
                    <div className="flex items-center gap-3">
                      <div
                        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-sm font-bold ${
                          isComplete
                            ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/50 dark:text-emerald-300"
                            : isActive
                              ? "bg-emerald-500 text-white"
                              : "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300"
                        }`}
                      >
                        {isComplete ? (
                          <CheckCircle2 size={18} />
                        ) : isLocked ? (
                          <Lock size={16} />
                        ) : (
                          String(level.id).padStart(2, "0")
                        )}
                      </div>

                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">
                          {level.title}
                        </p>

                        <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                          {level.difficulty}
                        </p>
                      </div>

                      {isActive && (
                        <ChevronRight
                          size={17}
                          className="text-emerald-600"
                        />
                      )}
                    </div>
                  </button>
                );
              })}
            </div>

            {/* TERMINAL PANEL */}
            <div
              className={`min-w-0 overflow-hidden border border-slate-800 bg-[#0b1220] shadow-lg ${
                isFullscreen
                  ? "fixed inset-0 z-[1000] flex flex-col rounded-none"
                  : "rounded-xl"
              }`}
              style={
                isFullscreen
                  ? {
                      height: "100dvh",
                      maxHeight: "100dvh",
                    }
                  : undefined
              }
            >
              <div className="flex shrink-0 items-center justify-between gap-3 border-b border-slate-700 bg-[#111c2d] px-4 py-3">
                <div className="flex min-w-0 items-center gap-2">
                  <div className="flex gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-full bg-red-500" />
                    <span className="h-2.5 w-2.5 rounded-full bg-amber-400" />
                    <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
                  </div>

                  <span className="truncate text-xs font-medium text-slate-300">
                    HackQuest — Level {activeLevel}
                  </span>
                </div>

                <div className="flex shrink-0 items-center gap-1">
                  <button
                    type="button"
                    onClick={resetTerminal}
                    title="Reset terminal view"
                    aria-label="Reset terminal view"
                    className="rounded-lg p-2 text-slate-400 transition hover:bg-slate-700 hover:text-white"
                  >
                    <RotateCcw size={16} />
                  </button>

                  <button
                    type="button"
                    onClick={toggleFullscreen}
                    title={isFullscreen ? "Exit fullscreen" : "Fullscreen"}
                    aria-label={isFullscreen ? "Exit fullscreen" : "Fullscreen"}
                    className="rounded-lg p-2 text-slate-400 transition hover:bg-slate-700 hover:text-white"
                  >
                    {isFullscreen ? (
                      <Minimize2 size={16} />
                    ) : (
                      <Maximize2 size={16} />
                    )}
                  </button>
                </div>
              </div>

              <div
                ref={terminalRef}
                className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-4 font-mono text-xs leading-6 text-emerald-300 sm:text-sm"
                style={{
                  WebkitOverflowScrolling: "touch",
                  touchAction: "pan-y",
                }}
              >
                {output.map((line, index) => {
  const isCommand = line.startsWith("player@");
  const isAccepted = line.includes("ACCEPTED!");
  const isPoints = line.startsWith("Total points:");
  const isUnlocked = line.includes("now unlocked");
  const isCongratulations = line.includes("Congratulations!");
  const isError =
    line.startsWith("bash:") ||
    line.startsWith("Submission rejected:") ||
    line.startsWith("Submission failed:");
  const isSeparator = line.startsWith("---");

  if (isAccepted) {
    return (
      <div
        key={`${index}-${line}`}
        className="my-3 rounded-xl border border-emerald-400/40 bg-emerald-400/10 p-4 shadow-lg shadow-emerald-950/20"
      >
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-full bg-emerald-400/20 text-emerald-300">
            <CheckCircle2 size={25} />
          </div>

          <div>
            <p className="text-[10px] font-bold tracking-[0.2em] text-emerald-300">
              MISSION ACCOMPLISHED
            </p>
            <p className="mt-1 text-lg font-black tracking-wide text-emerald-300">
              {line}
            </p>
          </div>
        </div>
      </div>
    );
  }

  if (isPoints) {
    return (
      <div
        key={`${index}-${line}`}
        className="my-2 flex items-center gap-3 rounded-lg border border-amber-400/30 bg-amber-400/10 px-4 py-3"
      >
        <Trophy size={21} className="text-amber-300" />
        <span className="text-sm font-bold text-amber-200">
          {line}
        </span>
        <span className="ml-auto text-xs font-black text-amber-300">
          +100 XP
        </span>
      </div>
    );
  }

  if (isUnlocked) {
    return (
      <div
        key={`${index}-${line}`}
        className="my-2 flex items-center gap-2 rounded-lg bg-cyan-400/10 px-3 py-2 text-sm font-semibold text-cyan-300"
      >
        <Unlock size={16} />
        {line}
      </div>
    );
  }

  if (isCongratulations) {
    return (
      <div
        key={`${index}-${line}`}
        className="my-3 rounded-xl border border-yellow-400/40 bg-yellow-400/10 p-4 text-center"
      >
        <Trophy size={30} className="mx-auto mb-2 text-yellow-300" />
        <p className="text-lg font-black text-yellow-200">
          {line}
        </p>
        <p className="mt-1 text-xs text-yellow-100/70">
          All five missions completed.
        </p>
      </div>
    );
  }

  return (
    <div
      key={`${index}-${line}`}
      className={`min-h-5 whitespace-pre-wrap break-words ${
        isCommand
          ? "font-bold text-emerald-300"
          : isError
            ? "font-medium text-red-400"
            : isSeparator
              ? "text-slate-600"
              : line.includes("Official competition")
                ? "text-emerald-200"
                : "text-slate-300"
      }`}
    >
      {line || "\u00A0"}
    </div>
  );
})}

                {isSubmitting && (
                  <div className="mt-2 flex items-center gap-2 text-amber-300">
                    <LoaderCircle size={14} className="animate-spin" />
                    Verifying flag with competition server…
                  </div>
                )}
              </div>

              <form
  onSubmit={runCommand}
  className="flex shrink-0 items-center gap-3 border-t border-emerald-500/20 bg-[#080f1c] px-3 py-3 pb-[calc(12px+env(safe-area-inset-bottom))] sm:px-5"
>
  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-emerald-400/20 bg-emerald-400/10">
    <Terminal size={17} className="text-emerald-400" />
  </div>

  <div className="flex min-w-0 flex-1 items-center gap-2 rounded-lg border border-slate-700 bg-[#101d2e] px-3 py-2.5 focus-within:border-emerald-400/70 focus-within:ring-1 focus-within:ring-emerald-400/30">
    <span className="shrink-0 font-mono font-bold text-emerald-400">
      $
    </span>

    <input
      ref={inputRef}
      value={command}
      onChange={(event) => setCommand(event.target.value)}
      autoComplete="off"
      autoCapitalize="none"
      autoCorrect="off"
      spellCheck={false}
      enterKeyHint="send"
      placeholder={
        progressLoading
          ? "Loading mission..."
          : isSubmitting
            ? "Verifying flag..."
            : "Enter a command..."
      }
      disabled={
        progressLoading ||
        isSubmitting ||
        !isEligibleStudent
      }
      aria-label="HackQuest terminal command"
      className="!min-w-0 !flex-1 !border-0 !bg-transparent !p-0 !font-mono !text-base !font-medium !text-white !outline-none !ring-0 !placeholder:text-slate-500 disabled:opacity-50"
      style={{
        color: "#ffffff",
        WebkitTextFillColor: "#ffffff",
        caretColor: "#34d399",
        opacity: 1,
      }}
    />
  </div>

  <button
    type="submit"
    disabled={
      progressLoading ||
      isSubmitting ||
      !isEligibleStudent ||
      !command.trim()
    }
    className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-lg bg-emerald-400 px-4 text-sm font-extrabold text-slate-950 shadow-lg shadow-emerald-500/10 transition hover:bg-emerald-300 active:scale-95 disabled:cursor-not-allowed disabled:opacity-40"
  >
    {isSubmitting ? (
      <LoaderCircle size={16} className="animate-spin" />
    ) : (
      <Play size={16} />
    )}

    <span className="hidden sm:inline">
      {isSubmitting ? "Checking" : "Run"}
    </span>
  </button>
</form>
            </div>
          </div>

          {/* MISSION DETAILS */}
          <div className="grid gap-4 md:grid-cols-2">
            <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
              <div className="mb-2 flex items-center gap-2">
                <Flag size={17} className="text-emerald-500" />

                <h3 className="font-semibold text-slate-900 dark:text-white">
                  Mission objective
                </h3>
              </div>

              <p className="text-sm leading-6 text-slate-600 dark:text-slate-300">
                {LEVELS[activeLevel - 1].objective}
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
              <div className="mb-2 flex items-center gap-2">
                <CircleHelp size={17} className="text-amber-500" />

                <h3 className="font-semibold text-slate-900 dark:text-white">
                  Mission hint
                </h3>
              </div>

              <p className="text-sm leading-6 text-slate-600 dark:text-slate-300">
                {LEVELS[activeLevel - 1].hint}
              </p>
            </div>
          </div>

          <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 dark:border-amber-900/50 dark:bg-amber-950/20">
            <div className="flex gap-3">
              <Command
                size={19}
                className="mt-0.5 shrink-0 text-amber-700 dark:text-amber-400"
              />

              <div>
                <p className="text-sm font-semibold text-amber-900 dark:text-amber-200">
                  Browser practice environment notice
                </p>

                <p className="mt-1 text-xs leading-5 text-amber-800 dark:text-amber-300">
                  This terminal simulates selected Linux commands against
                  a virtual HackQuest file system. It does not run a real
                  Linux shell or execute the original Bash scripts.
                  Official scores are stored in Supabase, but the simulated
                  files and flags are delivered to the browser and can be
                  inspected or modified. This is suitable for a practice
                  leaderboard, not a cheat-proof competition.
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* SCOREBOARD */}
      {activeTab === "scoreboard" && (
        <div className="space-y-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                HackQuest Scoreboard
              </h2>

              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                Campus-wide rankings based on official Supabase scores.
              </p>
            </div>

            <button
              type="button"
              onClick={() => void fetchLeaderboard()}
              disabled={leaderboardLoading}
              className="inline-flex w-fit items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <RefreshCw
                size={15}
                className={leaderboardLoading ? "animate-spin" : ""}
              />

              Refresh rankings
            </button>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
              <Trophy className="mb-3 text-amber-500" size={22} />

              <p className="text-xs text-slate-500 dark:text-slate-400">
                Your official points
              </p>

              <p className="mt-1 text-2xl font-bold text-slate-900 dark:text-white">
                {progressLoading ? "—" : score}
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
              <CheckCircle2 className="mb-3 text-emerald-500" size={22} />

              <p className="text-xs text-slate-500 dark:text-slate-400">
                Levels completed
              </p>

              <p className="mt-1 text-2xl font-bold text-slate-900 dark:text-white">
                {progressLoading ? "—" : `${completedLevels}/5`}
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
              <Flag className="mb-3 text-blue-500" size={22} />

              <p className="text-xs text-slate-500 dark:text-slate-400">
                Remaining levels
              </p>

              <p className="mt-1 text-2xl font-bold text-slate-900 dark:text-white">
                {progressLoading ? "—" : 5 - completedLevels}
              </p>
            </div>
          </div>

          <div className="overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
            <div className="flex flex-col gap-1 border-b border-slate-200 p-4 dark:border-slate-800 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h3 className="font-semibold text-slate-900 dark:text-white">
                  Competition rankings
                </h3>

                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  {studentName} · {leaderboard.length} ranked participant
                  {leaderboard.length === 1 ? "" : "s"}
                </p>
              </div>

              <span className="text-xs text-slate-500 dark:text-slate-400">
                Maximum 100 entries
              </span>
            </div>

            {leaderboardLoading && leaderboard.length === 0 ? (
              <div
                className="p-8 text-center text-sm text-slate-500 dark:text-slate-400"
                role="status"
                aria-live="polite"
              >
                Loading campus rankings…
              </div>
            ) : leaderboardError && leaderboard.length === 0 ? (
              <div
                className="p-6 text-sm text-red-600 dark:text-red-400"
                role="alert"
              >
                Could not load scoreboard: {leaderboardError}
              </div>
            ) : leaderboard.length === 0 ? (
              <div className="p-8 text-center">
                <Trophy
                  className="mx-auto mb-3 text-slate-300 dark:text-slate-600"
                  size={30}
                />

                <p className="font-semibold text-slate-800 dark:text-slate-200">
                  No scores yet
                </p>

                <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                  Complete the first HackQuest level to appear on the
                  leaderboard.
                </p>
              </div>
            ) : (
              <>
                {leaderboardError && (
                  <div
                    className="border-b border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-800 dark:border-amber-900/50 dark:bg-amber-950/20 dark:text-amber-200"
                    role="status"
                  >
                    Refresh failed. Showing the last successfully loaded
                    rankings. {leaderboardError}
                  </div>
                )}

                <div className="overflow-x-auto">
                  <table className="w-full min-w-[620px] text-left text-sm">
                    <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500 dark:bg-slate-800/70 dark:text-slate-400">
                      <tr>
                        <th className="px-4 py-3 font-semibold">Rank</th>
                        <th className="px-4 py-3 font-semibold">Student</th>
                        <th className="px-4 py-3 font-semibold">Progress</th>
                        <th className="px-4 py-3 text-right font-semibold">
                          Points
                        </th>
                      </tr>
                    </thead>

                    <tbody>
                      {leaderboard.map((entry) => {
                        const isCurrentUser =
                          entry.is_current_user === true;

                        return (
                          <tr
                            key={entry.rank}
                            aria-current={
                              isCurrentUser ? "true" : undefined
                            }
                            className={`border-t border-slate-100 dark:border-slate-800 ${
                              isCurrentUser
                                ? "border-l-4 border-l-orange-400 bg-orange-50/90 dark:border-l-orange-400 dark:bg-orange-500/10"
                                : ""
                            }`}
                          >
                            <td className="px-4 py-4">
                              <span
                                className={`inline-flex h-8 min-w-8 items-center justify-center rounded-full px-2 text-xs font-bold ${
                                  entry.rank === 1
                                    ? "bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300"
                                    : entry.rank === 2
                                      ? "bg-slate-200 text-slate-700 dark:bg-slate-700 dark:text-slate-200"
                                      : entry.rank === 3
                                        ? "bg-orange-100 text-orange-800 dark:bg-orange-900/40 dark:text-orange-300"
                                        : "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300"
                                }`}
                              >
                                {entry.rank}
                              </span>
                            </td>

                            <td className="px-4 py-4 font-medium text-slate-900 dark:text-white">
                              <div className="flex flex-wrap items-center gap-2">
                                <span>
                                  {entry.student_name || "CampusFlow student"}
                                </span>

                                {isCurrentUser && (
                                  <span className="rounded-full bg-orange-100 px-2 py-0.5 text-[10px] font-extrabold tracking-wide text-orange-800 dark:bg-orange-900/60 dark:text-orange-200">
                                    YOU
                                  </span>
                                )}
                              </div>
                            </td>

                            <td className="px-4 py-4 text-slate-600 dark:text-slate-300">
                              {entry.completed_levels}/5 levels
                            </td>

                            <td className="px-4 py-4 text-right font-bold tabular-nums text-emerald-700 dark:text-emerald-400">
                              {entry.points}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </>
            )}
          </div>

          <div className="rounded-xl border border-blue-200 bg-blue-50 p-4 dark:border-blue-900/50 dark:bg-blue-950/20">
            <p className="text-sm font-semibold text-blue-900 dark:text-blue-200">
              How scoring works
            </p>

            <p className="mt-1 text-xs leading-5 text-blue-800 dark:text-blue-300">
              Each accepted level awards 100 points. Scores and rankings
              are stored centrally in Supabase, so students can see the
              same leaderboard across accounts and devices. The scoreboard
              displays student names, completed levels and points only.
            </p>
          </div>
        </div>
      )}

      {/* LEARNING */}
      {activeTab === "learning" && (
        <div className="space-y-4">
          <div>
            <h2 className="text-xl font-bold text-slate-900 dark:text-white">
              Cybersecurity Learning
            </h2>

            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              Build the skills needed to solve the HackQuest missions.
            </p>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            {[
              {
                level: "LEVEL 01",
                title: "Linux Files & Directories",
                topic:
                  "Hidden files, directories, navigation and permissions.",
                commands: "pwd · ls · ls -la · cd · cat",
              },
              {
                level: "LEVEL 02",
                title: "File Searching",
                topic:
                  "Search directories and locate information inside files.",
                commands: "find · grep · grep -R",
              },
              {
                level: "LEVEL 03",
                title: "Base64 Encoding",
                topic:
                  "Understand encoded messages and decode Base64 data.",
                commands: "base64 · base64 -d",
              },
              {
                level: "LEVEL 04",
                title: "File Identification",
                topic:
                  "Identify misleading extensions and extract readable data.",
                commands: "file · strings",
              },
              {
                level: "LEVEL 05",
                title: "Digital Investigation",
                topic:
                  "Combine searching, reading and evidence investigation.",
                commands: "find · cat · file · strings",
              },
            ].map((lesson) => (
              <div
                key={lesson.level}
                className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900"
              >
                <div className="mb-3 flex items-center justify-between">
                  <span className="rounded-md bg-emerald-50 px-2 py-1 text-[10px] font-bold tracking-wider text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300">
                    {lesson.level}
                  </span>

                  <Code2 size={18} className="text-slate-400" />
                </div>

                <h3 className="font-semibold text-slate-900 dark:text-white">
                  {lesson.title}
                </h3>

                <p className="mt-2 text-sm leading-6 text-slate-600 dark:text-slate-300">
                  {lesson.topic}
                </p>

                <div className="mt-4 rounded-lg bg-slate-100 px-3 py-2 font-mono text-[11px] text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                  {lesson.commands}
                </div>
              </div>
            ))}
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-start gap-3">
              <BookOpen
                size={21}
                className="mt-0.5 shrink-0 text-emerald-500"
              />

              <div>
                <h3 className="font-semibold text-slate-900 dark:text-white">
                  Learn by doing
                </h3>

                <p className="mt-1 text-sm leading-6 text-slate-600 dark:text-slate-300">
                  Read the mission instructions, practice the commands in
                  HackQuest and investigate the files yourself. The goal
                  is to understand why each command works, not just to
                  recover a flag.
                </p>

                <button
                  type="button"
                  onClick={() => setActiveTab("hackquest")}
                  className="mt-4 inline-flex items-center gap-2 rounded-lg bg-emerald-500 px-4 py-2.5 text-sm font-semibold text-slate-950 transition hover:bg-emerald-400"
                >
                  <Terminal size={16} />
                  Open HackQuest
                  <ChevronRight size={15} />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* CERTIFICATE PREVIEW */}
      {certificatePreviewBlob && (
        <div
          className="fixed inset-0 z-[1100] flex items-center justify-center bg-slate-950/80 p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="hackquest-certificate-preview-title"
        >
          <section className="relative z-10 flex h-[100dvh] w-full max-w-5xl flex-col overflow-hidden bg-slate-100 shadow-2xl dark:bg-slate-900 sm:h-[95dvh] sm:rounded-2xl">
            <header className="flex shrink-0 items-center justify-between gap-3 border-b border-slate-200 bg-white px-3 py-3 dark:border-slate-700 dark:bg-slate-900 sm:px-5">
              <div className="min-w-0">
                <h2
                  id="hackquest-certificate-preview-title"
                  className="truncate text-base font-bold text-slate-900 dark:text-white"
                >
                  Certificate preview
                </h2>

                <p className="text-xs text-slate-500 dark:text-slate-400">
                  CampusFlow HackQuest
                </p>
              </div>

              <div className="flex shrink-0 items-center gap-2">
                <button
                  type="button"
                  onClick={() => void downloadPreviewedCertificate()}
                  className="inline-flex min-h-10 items-center justify-center gap-2 rounded-lg bg-emerald-600 px-3 py-2 text-xs font-semibold text-white transition hover:bg-emerald-700 sm:px-4 sm:text-sm"
                >
                  <Download size={16} />

                  <span className="hidden sm:inline">
                    Download PDF
                  </span>

                  <span className="sm:hidden">Save PDF</span>
                </button>

                <button
                  type="button"
                  onClick={closeCertificatePreview}
                  aria-label="Close certificate preview"
                  className="inline-flex size-10 shrink-0 items-center justify-center rounded-lg border border-slate-200 text-slate-600 transition hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                >
                  <span
                    aria-hidden="true"
                    className="text-2xl leading-none"
                  >
                    ×
                  </span>
                </button>
              </div>
            </header>

            <main className="relative min-h-0 flex-1 bg-slate-200 dark:bg-slate-950">
              {certificatePreviewUrl ? (
                <iframe
                  src={certificatePreviewUrl}
                  title="CampusFlow HackQuest certificate PDF"
                  className="h-full w-full border-0 bg-white"
                />
              ) : (
                <div
                  className="flex h-full items-center justify-center text-sm text-slate-500 dark:text-slate-400"
                  role="status"
                >
                  Preparing certificate preview…
                </div>
              )}
            </main>

            <footer className="flex shrink-0 flex-wrap items-center justify-center gap-x-2 gap-y-1 border-t border-slate-200 bg-white px-4 py-2 text-center text-xs text-slate-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-400">
              <span>
                Use the PDF viewer controls to navigate or print.
              </span>

              {certificatePreviewUrl && (
                <a
                  href={certificatePreviewUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="font-semibold text-emerald-700 underline underline-offset-2 dark:text-emerald-400"
                >
                  Open in new tab
                </a>
              )}
            </footer>
          </section>
        </div>
      )}
    </div>
  );
}