"use client";

import { useMemo, useRef, useState, type FormEvent } from "react";
import { useGSAP } from "@gsap/react";
import { gsap } from "gsap";
import {
  MOTION_EASES,
  ensureMotionEases,
  prefersReducedMotion,
  shakeElement,
} from "@/lib/motion";
import { flattenWriteInName } from "@/lib/voting-client";
import type {
  BallotConfig,
  Candidate,
  SecondCandidate,
  VoteChoice,
} from "@/lib/voting-types";
import {
  ArrowRightIcon,
  ChevronLeftIcon,
  CloseIcon,
  PlusIcon,
} from "@/components/svg/UiIcons";
import { ChoiceMarkSvg } from "@/components/svg/VotingMotionArt";
import type { ValidatedContestSummary } from "./ConfirmBallotModal";

export interface WriteInRow {
  key: string;
  value: string;
}

export interface ValidatedBallotSubmission {
  firstVotes: Record<string, VoteChoice>;
  firstWriteIns: string[];
  firstSummary: ValidatedContestSummary;
  secondVotes: Record<string, VoteChoice>;
  secondWriteIns: string[];
  secondSummary: ValidatedContestSummary;
}

interface BallotFormStepProps {
  ballot: BallotConfig;
  submitting: boolean;
  onBackToInstructions: () => void;
  onToast: (message: string) => void;
  onValidatedSubmit: (validated: ValidatedBallotSubmission) => void;
}

const CHOICE_META: readonly {
  value: VoteChoice;
  label: string;
}[] = [
  { value: "agree", label: "同意" },
  { value: "disagree", label: "不同意" },
  { value: "abstain", label: "弃权" },
];

function QuotaDots({ max, filled }: { max: number; filled: number }) {
  return (
    <div className="flex flex-wrap gap-1" aria-hidden="true">
      {Array.from({ length: max }).map((_, idx) => (
        <span
          key={idx}
          className={`h-2.5 w-2.5 rounded-full transition-all duration-200 ${
            idx < filled
              ? "scale-100 bg-[#3152F4]"
              : "scale-90 bg-[#102448]/15"
          }`}
        />
      ))}
    </div>
  );
}

function UnitProgressRing({ filled, max }: { filled: number; max: number }) {
  const ratio = max > 0 ? Math.min(1, filled / max) : 0;
  const r = 8;
  const c = 2 * Math.PI * r;
  return (
    <svg viewBox="0 0 22 22" className="h-5 w-5 shrink-0" aria-hidden="true">
      <circle
        cx="11"
        cy="11"
        r={r}
        fill="none"
        stroke="currentColor"
        strokeOpacity="0.22"
        strokeWidth="2.5"
      />
      <circle
        cx="11"
        cy="11"
        r={r}
        fill="none"
        stroke="currentColor"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeDasharray={c}
        strokeDashoffset={c * (1 - ratio)}
        transform="rotate(-90 11 11)"
        style={{ transition: "stroke-dashoffset 260ms ease" }}
      />
    </svg>
  );
}

function CandidateChoiceButtons({
  candidateName,
  selected,
  disabled,
  onSelect,
}: {
  candidateName: string;
  selected?: VoteChoice;
  disabled: boolean;
  onSelect: (choice: VoteChoice, buttonEl: HTMLButtonElement) => void;
}) {
  return (
    <div
      role="radiogroup"
      aria-label={`对候选人${candidateName}的意见`}
      className="grid grid-cols-3 gap-2"
    >
      {CHOICE_META.map((item) => {
        const active = selected === item.value;
        let activeClass =
          "border-[rgba(16,36,72,0.18)] bg-[#F5F7FB] text-[#102448] hover:bg-[#E9F0FF]";
        if (active) {
          if (item.value === "agree") {
            activeClass =
              "border-[#102448] bg-[#3152F4] text-[#FFFFFF] shadow-[-2px_2px_0_#102448]";
          } else if (item.value === "disagree") {
            activeClass =
              "border-[#991B1B] bg-[#D93848] text-[#FFFFFF] shadow-[-2px_2px_0_#7F1D1D]";
          } else {
            activeClass =
              "border-[#102448] bg-[#526380] text-[#FFFFFF] shadow-[-2px_2px_0_#102448]";
          }
        }
        return (
          <button
            key={item.value}
            type="button"
            role="radio"
            aria-checked={active}
            aria-label={`${item.label}${candidateName}`}
            disabled={disabled}
            onClick={(event) => onSelect(item.value, event.currentTarget)}
            className={`flex min-h-11 cursor-pointer items-center justify-center gap-1.5 rounded-xl border-[1.5px] px-2 py-2 text-[14px] transition-colors disabled:opacity-60 ${activeClass}`}
          >
            <ChoiceMarkSvg
              choice={item.value}
              active={active}
              className="h-4 w-4 shrink-0"
            />
            <span>{item.label}</span>
          </button>
        );
      })}
    </div>
  );
}

export function BallotFormStep({
  ballot,
  submitting,
  onBackToInstructions,
  onToast,
  onValidatedSubmit,
}: BallotFormStepProps) {
  const formRef = useRef<HTMLFormElement>(null);
  const seqRef = useRef(0);
  const [firstChoices, setFirstChoices] = useState<Record<string, VoteChoice>>(
    {},
  );
  const [firstWriteIns, setFirstWriteIns] = useState<WriteInRow[]>([]);
  const [secondChoices, setSecondChoices] = useState<
    Record<string, VoteChoice>
  >({});
  const [secondWriteIns, setSecondWriteIns] = useState<WriteInRow[]>([]);

  const [firstMissingIds, setFirstMissingIds] = useState<string[]>([]);
  const [secondMissingIds, setSecondMissingIds] = useState<string[]>([]);
  const [firstCandidateError, setFirstCandidateError] = useState("");
  const [firstWriteinError, setFirstWriteinError] = useState("");
  const [secondCandidateError, setSecondCandidateError] = useState("");
  const [secondWriteinError, setSecondWriteinError] = useState("");

  const { contextSafe } = useGSAP(
    () => {
      const form = formRef.current;
      if (!form) return;
      ensureMotionEases();
      const select = gsap.utils.selector(form);
      const cards = select<HTMLElement>("[data-contest-section]");
      if (prefersReducedMotion()) {
        gsap.set(cards, { autoAlpha: 1, y: 0 });
        return;
      }
      gsap.fromTo(
        cards,
        { autoAlpha: 0, y: 18, willChange: "transform,opacity" },
        {
          autoAlpha: 1,
          y: 0,
          duration: 0.42,
          stagger: 0.08,
          ease: MOTION_EASES.smooth,
          clearProps: "transform,willChange",
        },
      );
    },
    { scope: formRef },
  );

  const popButton = contextSafe((buttonEl: HTMLButtonElement) => {
    if (prefersReducedMotion()) return;
    gsap.fromTo(
      buttonEl,
      { scale: 0.93 },
      {
        keyframes: [
          { scale: 1.04, duration: 0.14 },
          { scale: 1, duration: 0.18 },
        ],
        ease: "power2.out",
        clearProps: "scale",
      },
    );
  });

  const firstFilled = Object.keys(firstChoices).length;
  const firstOfficialAgrees = Object.values(firstChoices).filter(
    (v) => v === "agree",
  ).length;
  const firstNamedWriteIns = firstWriteIns.filter((r) => r.value.trim()).length;
  const firstTotalAgrees = firstOfficialAgrees + firstNamedWriteIns;

  const secondFilled = Object.keys(secondChoices).length;
  const secondOfficialAgrees = Object.values(secondChoices).filter(
    (v) => v === "agree",
  ).length;
  const secondNamedWriteIns = secondWriteIns.filter((r) =>
    r.value.trim(),
  ).length;
  const secondTotalAgrees = secondOfficialAgrees + secondNamedWriteIns;

  const allCandidatesFilled =
    firstFilled === ballot.candidates.length &&
    secondFilled === ballot.secondBallot.candidates.length;

  const groupedSecondCandidates = useMemo(() => {
    const groups: {
      groupName: string;
      items: { candidate: SecondCandidate; index: number }[];
    }[] = [];
    const map = new Map<
      string,
      { candidate: SecondCandidate; index: number }[]
    >();
    ballot.secondBallot.candidates.forEach((candidate, index) => {
      const list = map.get(candidate.group) || [];
      list.push({ candidate, index });
      if (!map.has(candidate.group)) {
        map.set(candidate.group, list);
        groups.push({ groupName: candidate.group, items: list });
      }
    });
    return groups;
  }, [ballot.secondBallot.candidates]);

  function handleSelectFirst(
    candidate: Candidate,
    choice: VoteChoice,
    buttonEl: HTMLButtonElement,
  ) {
    if (submitting) return;
    const current = firstChoices[candidate.id];
    if (
      choice === "agree" &&
      current !== "agree" &&
      firstTotalAgrees >= ballot.maxApprovals
    ) {
      shakeElement(buttonEl);
      onToast(`本项最多同意 ${ballot.maxApprovals} 名，请先调整其他选择`);
      return;
    }
    popButton(buttonEl);
    setFirstChoices((prev) => ({ ...prev, [candidate.id]: choice }));
    setFirstMissingIds((prev) => prev.filter((id) => id !== candidate.id));
    setFirstCandidateError("");
  }

  function handleSelectSecond(
    candidate: SecondCandidate,
    choice: VoteChoice,
    buttonEl: HTMLButtonElement,
  ) {
    if (submitting) return;
    const current = secondChoices[candidate.id];
    if (
      choice === "agree" &&
      current !== "agree" &&
      secondTotalAgrees >= ballot.secondBallot.maxApprovals
    ) {
      shakeElement(buttonEl);
      onToast(
        `本项最多同意 ${ballot.secondBallot.maxApprovals} 名，请先调整其他选择`,
      );
      return;
    }

    if (
      choice === "agree" &&
      current !== "agree" &&
      candidate.group &&
      ballot.secondBallot.maxPerGroup
    ) {
      const groupAgreeCount = ballot.secondBallot.candidates.filter(
        (item) =>
          item.id !== candidate.id &&
          item.group === candidate.group &&
          secondChoices[item.id] === "agree",
      ).length;
      if (groupAgreeCount >= ballot.secondBallot.maxPerGroup) {
        shakeElement(buttonEl);
        onToast(
          `${candidate.group}最多同意 ${ballot.secondBallot.maxPerGroup} 名`,
        );
        return;
      }
    }

    popButton(buttonEl);
    setSecondChoices((prev) => ({ ...prev, [candidate.id]: choice }));
    setSecondMissingIds((prev) => prev.filter((id) => id !== candidate.id));
    setSecondCandidateError("");
  }

  function handleAddWriteIn(target: "first" | "second") {
    if (submitting) return;
    if (target === "first") {
      const available = Math.max(0, ballot.maxApprovals - firstOfficialAgrees);
      if (firstWriteIns.length >= available) {
        onToast(`本项最多同意 ${ballot.maxApprovals} 名，另选名额已用完`);
        return;
      }
      seqRef.current += 1;
      setFirstWriteIns((prev) => [
        ...prev,
        { key: `first-w-${seqRef.current}`, value: "" },
      ]);
      setFirstWriteinError("");
      return;
    }

    const available = Math.max(
      0,
      ballot.secondBallot.maxApprovals - secondOfficialAgrees,
    );
    if (secondWriteIns.length >= available) {
      onToast(
        `本项最多同意 ${ballot.secondBallot.maxApprovals} 名，另选名额已用完`,
      );
      return;
    }
    seqRef.current += 1;
    setSecondWriteIns((prev) => [
      ...prev,
      { key: `second-w-${seqRef.current}`, value: "" },
    ]);
    setSecondWriteinError("");
  }

  function focusAndShakeElement(id: string) {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "center" });
      window.setTimeout(() => shakeElement(el), 180);
    }
  }

  function validateSingleContest(params: {
    candidates: { id: string; name: string; group?: string }[];
    choices: Record<string, VoteChoice>;
    writeIns: WriteInRow[];
    maxApprovals: number;
    maxPerGroup?: number;
    setMissingIds: (ids: string[]) => void;
    setCandidateError: (msg: string) => void;
    setWriteinError: (msg: string) => void;
    cardIdPrefix: string;
    writeinSectionId: string;
  }): {
    votes: Record<string, VoteChoice>;
    writeIns: string[];
    summary: ValidatedContestSummary;
  } | null {
    params.setCandidateError("");
    params.setWriteinError("");

    const missing = params.candidates.filter((c) => !params.choices[c.id]);
    if (missing.length > 0) {
      params.setMissingIds(missing.map((c) => c.id));
      params.setCandidateError(`还有 ${missing.length} 位候选人尚未选择意见`);
      focusAndShakeElement(`${params.cardIdPrefix}-${missing[0].id}`);
      return null;
    }
    params.setMissingIds([]);

    const officialNames = new Set(
      params.candidates.map((c) => flattenWriteInName(c.name)),
    );
    const names: string[] = [];
    const seen = new Set<string>();

    for (const row of params.writeIns) {
      const name = flattenWriteInName(row.value);
      if (!name) {
        params.setWriteinError("请填写另选人姓名，或删除空白行");
        focusAndShakeElement(params.writeinSectionId);
        return null;
      }
      if (officialNames.has(name)) {
        params.setWriteinError(`“${name}”已在正式候选人名单中`);
        focusAndShakeElement(params.writeinSectionId);
        return null;
      }
      if (seen.has(name)) {
        params.setWriteinError(`另选他人中的“${name}”重复填写`);
        focusAndShakeElement(params.writeinSectionId);
        return null;
      }
      seen.add(name);
      names.push(name);
    }

    const agreeCandidates = params.candidates.filter(
      (c) => params.choices[c.id] === "agree",
    );
    if (params.maxPerGroup) {
      const groupCounts = new Map<string, number>();
      for (const candidate of agreeCandidates) {
        if (!candidate.group) continue;
        groupCounts.set(
          candidate.group,
          (groupCounts.get(candidate.group) || 0) + 1,
        );
      }
      for (const [group, count] of groupCounts) {
        if (count > params.maxPerGroup) {
          params.setCandidateError(
            `${group}最多同意 ${params.maxPerGroup} 名`,
          );
          return null;
        }
      }
    }

    if (agreeCandidates.length + names.length > params.maxApprovals) {
      params.setWriteinError(
        `包括另选人在内最多选择 ${params.maxApprovals} 名`,
      );
      focusAndShakeElement(params.writeinSectionId);
      return null;
    }

    return {
      votes: { ...params.choices },
      writeIns: names,
      summary: {
        agreeNames: [...agreeCandidates.map((c) => c.name), ...names],
        disagreeCount: Object.values(params.choices).filter(
          (v) => v === "disagree",
        ).length,
        abstainCount: Object.values(params.choices).filter(
          (v) => v === "abstain",
        ).length,
      },
    };
  }

  function handleFormSubmit(event: FormEvent) {
    event.preventDefault();
    if (submitting) return;

    const first = validateSingleContest({
      candidates: ballot.candidates,
      choices: firstChoices,
      writeIns: firstWriteIns,
      maxApprovals: ballot.maxApprovals,
      setMissingIds: setFirstMissingIds,
      setCandidateError: setFirstCandidateError,
      setWriteinError: setFirstWriteinError,
      cardIdPrefix: "first-cand",
      writeinSectionId: "first-writein-section",
    });
    if (!first) return;

    const second = validateSingleContest({
      candidates: ballot.secondBallot.candidates,
      choices: secondChoices,
      writeIns: secondWriteIns,
      maxApprovals: ballot.secondBallot.maxApprovals,
      maxPerGroup: ballot.secondBallot.maxPerGroup,
      setMissingIds: setSecondMissingIds,
      setCandidateError: setSecondCandidateError,
      setWriteinError: setSecondWriteinError,
      cardIdPrefix: "second-cand",
      writeinSectionId: "second-writein-section",
    });
    if (!second) return;

    onValidatedSubmit({
      firstVotes: first.votes,
      firstWriteIns: first.writeIns,
      firstSummary: first.summary,
      secondVotes: second.votes,
      secondWriteIns: second.writeIns,
      secondSummary: second.summary,
    });
  }

  const firstAvailableWriteIns = Math.max(
    0,
    ballot.maxApprovals - firstOfficialAgrees,
  );
  const secondAvailableWriteIns = Math.max(
    0,
    ballot.secondBallot.maxApprovals - secondOfficialAgrees,
  );

  return (
    <form
      ref={formRef}
      onSubmit={handleFormSubmit}
      noValidate
      className="mx-auto w-full max-w-[880px] pb-32"
    >
      {/* Top quick contest bar */}
      <div className="mb-5 flex flex-wrap items-center justify-between gap-2.5 rounded-2xl border-[1.5px] border-[#102448] bg-[#FFFFFF] px-3.5 py-2.5 shadow-[-3px_3px_0_#102448]">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              document
                .getElementById("contest-first")
                ?.scrollIntoView({ behavior: "smooth", block: "start" });
            }}
            className="min-h-10 cursor-pointer rounded-full border border-[#102448] bg-[#DCE6FF] px-3.5 py-1.5 text-[13px] text-[#102448]"
          >
            主席团 {firstFilled}/{ballot.candidates.length}
          </button>
          <button
            type="button"
            onClick={() => {
              document
                .getElementById("contest-second")
                ?.scrollIntoView({ behavior: "smooth", block: "start" });
            }}
            className="min-h-10 cursor-pointer rounded-full border border-[#102448] bg-[#E9F0FF] px-3.5 py-1.5 text-[13px] text-[#102448]"
          >
            常任代表 {secondFilled}/{ballot.secondBallot.candidates.length}
          </button>
        </div>
        <button
          type="button"
          onClick={onBackToInstructions}
          className="inline-flex min-h-10 cursor-pointer items-center gap-1 rounded-full border border-[rgba(16,36,72,0.18)] bg-[#F5F7FB] px-3.5 py-1.5 text-[13px] text-[#102448] hover:bg-[#DCE6FF]"
        >
          <ChevronLeftIcon className="h-4 w-4" />
          <span>查看投票说明</span>
        </button>
      </div>

      {/* Contest 1: 主席团 */}
      <section
        id="contest-first"
        data-contest-section=""
        className="card-tactile p-4 sm:p-6"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[rgba(16,36,72,0.1)] pb-4">
          <div>
            <span className="inline-block rounded-full bg-[#DCE6FF] px-2.5 py-0.5 text-[12px] text-[#102448]">
              第一张选票
            </span>
            <h2 className="mt-1.5 mb-0 text-[22px] font-normal text-[#102448]">
              {ballot.ballotTitle}
            </h2>
          </div>
          <div className="rounded-2xl border border-[rgba(16,36,72,0.14)] bg-[#F5F7FB] px-3.5 py-2 text-right">
            <div className="text-[12px] text-[#526380]">已填写进度</div>
            <div className="font-code text-[18px] text-[#102448]">
              {firstFilled} / {ballot.candidates.length}
            </div>
          </div>
        </div>

        <p className="mt-3 mb-4 text-[14px] text-[#526380]">
          候选人 {ballot.candidates.length} 名，应选 {ballot.maxApprovals}{" "}
          名，含另选人在内同意人数不得超过 {ballot.maxApprovals} 名。
        </p>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {ballot.candidates.map((candidate, index) => {
            const selected = firstChoices[candidate.id];
            const hasError = firstMissingIds.includes(candidate.id);
            return (
              <article
                key={candidate.id}
                id={`first-cand-${candidate.id}`}
                className={`rounded-2xl border-[1.5px] p-4 transition-colors ${
                  hasError
                    ? "border-[#D93848] bg-[#FFF1F2]"
                    : selected === "agree"
                      ? "border-[#3152F4] bg-[#E9F0FF]/55"
                      : selected
                        ? "border-[rgba(16,36,72,0.22)] bg-[#FFFFFF]"
                        : "border-[rgba(16,36,72,0.14)] bg-[#FFFFFF]"
                }`}
              >
                <div className="mb-3 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <span className="font-code flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#102448] text-[12px] text-[#FFFFFF]">
                      {index + 1}
                    </span>
                    <h3 className="m-0 text-[18px] font-normal text-[#102448]">
                      {candidate.name}
                    </h3>
                    {candidate.note ? (
                      <span className="rounded-full bg-[#DCE6FF] px-2 py-0.5 text-[12px] text-[#102448]">
                        {candidate.note}
                      </span>
                    ) : null}
                  </div>
                  <span
                    className={`text-[12px] ${
                      hasError
                        ? "text-[#D93848]"
                        : selected === "agree"
                          ? "text-[#3152F4]"
                          : "text-[#526380]"
                    }`}
                  >
                    {selected
                      ? CHOICE_META.find((m) => m.value === selected)?.label
                      : hasError
                        ? "请选择"
                        : "尚未选择"}
                  </span>
                </div>
                <CandidateChoiceButtons
                  candidateName={candidate.name}
                  selected={selected}
                  disabled={submitting}
                  onSelect={(choice, buttonEl) =>
                    handleSelectFirst(candidate, choice, buttonEl)
                  }
                />
              </article>
            );
          })}
        </div>

        {firstCandidateError ? (
          <p
            role="alert"
            className="mt-3 mb-0 rounded-xl border border-[#D93848]/30 bg-[#FFF1F2] px-3.5 py-2.5 text-[14px] text-[#B91C1C]"
          >
            {firstCandidateError}
          </p>
        ) : null}

        {/* First Write-ins */}
        <div
          id="first-writein-section"
          className="mt-5 rounded-2xl border border-[rgba(16,36,72,0.14)] bg-[#F5F7FB] p-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="m-0 text-[17px] font-normal text-[#102448]">
                另选他人
              </h3>
              <p className="mt-0.5 mb-0 text-[13px] text-[#526380]">
                每填写一人计为同意 1 人，与候选人同意票合计不超过{" "}
                {ballot.maxApprovals} 人。
              </p>
            </div>
            <button
              type="button"
              disabled={
                submitting || firstWriteIns.length >= firstAvailableWriteIns
              }
              onClick={() => handleAddWriteIn("first")}
              className="pill-tactile flex min-h-11 cursor-pointer items-center gap-1.5 bg-[#FFFFFF] px-4 py-2 text-[14px] text-[#102448] disabled:cursor-not-allowed disabled:opacity-45"
            >
              <PlusIcon className="h-4 w-4 text-[#3152F4]" />
              <span>添加</span>
            </button>
          </div>

          {firstWriteIns.length > 0 ? (
            <div className="mt-3 space-y-2.5">
              {firstWriteIns.map((row, idx) => (
                <div key={row.key} className="flex items-center gap-2">
                  <span className="font-code flex h-11 w-9 shrink-0 items-center justify-center rounded-xl bg-[#DCE6FF] text-[13px] text-[#102448]">
                    {idx + 1}
                  </span>
                  <input
                    type="text"
                    maxLength={20}
                    placeholder="请输入另选人姓名"
                    value={row.value}
                    autoComplete="off"
                    spellCheck={false}
                    aria-label={`主席团另选他人第${idx + 1}人姓名`}
                    onChange={(event) => {
                      const val = event.target.value;
                      setFirstWriteIns((prev) =>
                        prev.map((item) =>
                          item.key === row.key ? { ...item, value: val } : item,
                        ),
                      );
                      setFirstWriteinError("");
                    }}
                    className="h-11 min-w-0 flex-1 rounded-xl border-[1.5px] border-[#102448]/30 bg-[#FFFFFF] px-3.5 text-[15px] text-[#102448] focus:border-[#3152F4] focus:outline-none"
                  />
                  <button
                    type="button"
                    aria-label={`删除第${idx + 1}位另选人`}
                    onClick={() => {
                      setFirstWriteIns((prev) =>
                        prev.filter((item) => item.key !== row.key),
                      );
                      setFirstWriteinError("");
                    }}
                    className="flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-[rgba(16,36,72,0.2)] bg-[#FFFFFF] text-[#526380] hover:border-[#D93848] hover:text-[#D93848]"
                  >
                    <CloseIcon className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
          ) : null}

          {firstWriteinError ? (
            <p
              role="alert"
              className="mt-3 mb-0 rounded-xl border border-[#D93848]/30 bg-[#FFF1F2] px-3.5 py-2 text-[13px] text-[#B91C1C]"
            >
              {firstWriteinError}
            </p>
          ) : null}
        </div>
      </section>

      {/* Contest 2: 常任代表 */}
      <section
        id="contest-second"
        data-contest-section=""
        className="card-tactile mt-6 p-4 sm:p-6"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[rgba(16,36,72,0.1)] pb-4">
          <div>
            <span className="inline-block rounded-full bg-[#E9F0FF] px-2.5 py-0.5 text-[12px] text-[#102448]">
              第二张选票
            </span>
            <h2 className="mt-1.5 mb-0 text-[22px] font-normal text-[#102448]">
              {ballot.secondBallot.ballotTitle}
            </h2>
          </div>
          <div className="rounded-2xl border border-[rgba(16,36,72,0.14)] bg-[#F5F7FB] px-3.5 py-2 text-right">
            <div className="text-[12px] text-[#526380]">已填写进度</div>
            <div className="font-code text-[18px] text-[#102448]">
              {secondFilled} / {ballot.secondBallot.candidates.length}
            </div>
          </div>
        </div>

        <p className="mt-3 mb-4 text-[14px] text-[#526380]">
          应选 {ballot.secondBallot.maxApprovals} 名，每个选举单位最多同意{" "}
          {ballot.secondBallot.maxPerGroup} 名，可另选他人。
        </p>

        <div className="space-y-4">
          {groupedSecondCandidates.map((group) => {
            const unitAgrees = group.items.filter(
              ({ candidate }) => secondChoices[candidate.id] === "agree",
            ).length;
            return (
              <div
                key={group.groupName}
                className="rounded-2xl border border-[rgba(16,36,72,0.12)] bg-[#F5F7FB]/80 p-3.5 sm:p-4"
              >
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[16px] text-[#102448]">
                    {group.groupName}
                  </span>
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[12px] transition-colors ${
                      unitAgrees >= ballot.secondBallot.maxPerGroup
                        ? "bg-[#3152F4] text-[#FFFFFF]"
                        : "bg-[#DCE6FF] text-[#102448]"
                    }`}
                  >
                    <UnitProgressRing
                      filled={unitAgrees}
                      max={ballot.secondBallot.maxPerGroup}
                    />
                    <span>
                      本单位已同意 {unitAgrees}/{ballot.secondBallot.maxPerGroup}
                    </span>
                  </span>
                </div>

                <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                  {group.items.map(({ candidate, index }) => {
                    const selected = secondChoices[candidate.id];
                    const hasError = secondMissingIds.includes(candidate.id);
                    return (
                      <article
                        key={candidate.id}
                        id={`second-cand-${candidate.id}`}
                        className={`rounded-2xl border-[1.5px] p-3.5 transition-colors ${
                          hasError
                            ? "border-[#D93848] bg-[#FFF1F2]"
                            : selected === "agree"
                              ? "border-[#3152F4] bg-[#FFFFFF]"
                              : "border-[rgba(16,36,72,0.14)] bg-[#FFFFFF]"
                        }`}
                      >
                        <div className="mb-2.5 flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <span className="font-code flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#102448] text-[11px] text-[#FFFFFF]">
                              {index + 1}
                            </span>
                            <h3 className="m-0 text-[17px] font-normal text-[#102448]">
                              {candidate.name}
                            </h3>
                          </div>
                          <span
                            className={`text-[12px] ${
                              hasError
                                ? "text-[#D93848]"
                                : selected === "agree"
                                  ? "text-[#3152F4]"
                                  : "text-[#526380]"
                            }`}
                          >
                            {selected
                              ? CHOICE_META.find((m) => m.value === selected)
                                  ?.label
                              : hasError
                                ? "请选择"
                                : "尚未选择"}
                          </span>
                        </div>
                        <CandidateChoiceButtons
                          candidateName={candidate.name}
                          selected={selected}
                          disabled={submitting}
                          onSelect={(choice, buttonEl) =>
                            handleSelectSecond(candidate, choice, buttonEl)
                          }
                        />
                      </article>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>

        {secondCandidateError ? (
          <p
            role="alert"
            className="mt-3 mb-0 rounded-xl border border-[#D93848]/30 bg-[#FFF1F2] px-3.5 py-2.5 text-[14px] text-[#B91C1C]"
          >
            {secondCandidateError}
          </p>
        ) : null}

        {/* Second Write-ins */}
        <div
          id="second-writein-section"
          className="mt-5 rounded-2xl border border-[rgba(16,36,72,0.14)] bg-[#F5F7FB] p-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="m-0 text-[17px] font-normal text-[#102448]">
                另选他人
              </h3>
              <p className="mt-0.5 mb-0 text-[13px] text-[#526380]">
                每填写一人计为同意 1 人，与同意人数合计不超过{" "}
                {ballot.secondBallot.maxApprovals} 人。
              </p>
            </div>
            <button
              type="button"
              disabled={
                submitting || secondWriteIns.length >= secondAvailableWriteIns
              }
              onClick={() => handleAddWriteIn("second")}
              className="pill-tactile flex min-h-11 cursor-pointer items-center gap-1.5 bg-[#FFFFFF] px-4 py-2 text-[14px] text-[#102448] disabled:cursor-not-allowed disabled:opacity-45"
            >
              <PlusIcon className="h-4 w-4 text-[#3152F4]" />
              <span>添加</span>
            </button>
          </div>

          {secondWriteIns.length > 0 ? (
            <div className="mt-3 space-y-2.5">
              {secondWriteIns.map((row, idx) => (
                <div key={row.key} className="flex items-center gap-2">
                  <span className="font-code flex h-11 w-9 shrink-0 items-center justify-center rounded-xl bg-[#DCE6FF] text-[13px] text-[#102448]">
                    {idx + 1}
                  </span>
                  <input
                    type="text"
                    maxLength={20}
                    placeholder="请输入另选人姓名"
                    value={row.value}
                    autoComplete="off"
                    spellCheck={false}
                    aria-label={`常任代表另选他人第${idx + 1}人姓名`}
                    onChange={(event) => {
                      const val = event.target.value;
                      setSecondWriteIns((prev) =>
                        prev.map((item) =>
                          item.key === row.key ? { ...item, value: val } : item,
                        ),
                      );
                      setSecondWriteinError("");
                    }}
                    className="h-11 min-w-0 flex-1 rounded-xl border-[1.5px] border-[#102448]/30 bg-[#FFFFFF] px-3.5 text-[15px] text-[#102448] focus:border-[#3152F4] focus:outline-none"
                  />
                  <button
                    type="button"
                    aria-label={`删除第${idx + 1}位另选人`}
                    onClick={() => {
                      setSecondWriteIns((prev) =>
                        prev.filter((item) => item.key !== row.key),
                      );
                      setSecondWriteinError("");
                    }}
                    className="flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-[rgba(16,36,72,0.2)] bg-[#FFFFFF] text-[#526380] hover:border-[#D93848] hover:text-[#D93848]"
                  >
                    <CloseIcon className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
          ) : null}

          {secondWriteinError ? (
            <p
              role="alert"
              className="mt-3 mb-0 rounded-xl border border-[#D93848]/30 bg-[#FFF1F2] px-3.5 py-2 text-[13px] text-[#B91C1C]"
            >
              {secondWriteinError}
            </p>
          ) : null}
        </div>
      </section>

      {/* Sticky Bottom Submit Dock */}
      <div className="fixed inset-x-0 bottom-0 z-30 border-t-[1.5px] border-[#102448] bg-[#FFFFFF]/96 px-4 pt-3 pb-[max(12px,env(safe-area-inset-bottom))] backdrop-blur-md">
        <div className="mx-auto flex max-w-[880px] flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="grid grid-cols-2 gap-3 sm:gap-5">
            <div>
              <div className="flex items-baseline justify-between gap-2 text-[13px]">
                <span className="text-[#526380]">主席团已同意</span>
                <span className="font-code text-[#102448]">
                  <strong className="font-normal text-[#3152F4]">
                    {firstTotalAgrees}
                  </strong>
                  /{ballot.maxApprovals}
                </span>
              </div>
              <div className="mt-1">
                <QuotaDots max={ballot.maxApprovals} filled={firstTotalAgrees} />
              </div>
            </div>

            <div>
              <div className="flex items-baseline justify-between gap-2 text-[13px]">
                <span className="text-[#526380]">常任代表已同意</span>
                <span className="font-code text-[#102448]">
                  <strong className="font-normal text-[#3152F4]">
                    {secondTotalAgrees}
                  </strong>
                  /{ballot.secondBallot.maxApprovals}
                </span>
              </div>
              <div className="mt-1">
                <QuotaDots
                  max={ballot.secondBallot.maxApprovals}
                  filled={secondTotalAgrees}
                />
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            {allCandidatesFilled ? (
              <span className="hidden rounded-full bg-[#DCFCE7] px-3 py-1 text-[12px] text-[#15803D] md:inline-block">
                已全部填写，可提交
              </span>
            ) : null}
            <button
              type="submit"
              disabled={submitting}
              className="pill-tactile--blue-shadow flex min-h-12 w-full shrink-0 cursor-pointer items-center justify-center gap-2 bg-[#102448] px-7 py-3 text-[16px] text-[#FFFFFF] sm:w-auto disabled:opacity-60"
            >
              <span>提交选票</span>
              <ArrowRightIcon className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
    </form>
  );
}
