'use client';

import React, { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { toast } from 'react-hot-toast';
import {
  Award,
  CheckCircle2,
  ClipboardList,
  HelpCircle,
  Loader2,
  XCircle,
} from 'lucide-react';
import { useAuth } from '@/app/contexts/AuthContext';
import Header from '@/app/web/components/header';
import { EmployeeHeader } from '@/components/EmployeeHeader';
import SubHeader from '@/components/subheader';
import Footer from '@/components/footer';
import Breadcrumb from '@/components/Breadcrumb';
import { catalogApi, studentApi } from '@/services/lms';
import type {
  ApiError,
  LmsCourseDetail,
  LmsQuiz,
  LmsQuizQuestion,
  LmsQuizStartResult,
  LmsQuizSubmitResult,
} from '@/types/lms';
import { SectionLoading } from '@/components/LoadingStates';
import { logger } from '@/app/lib/logger';

type Answers = Record<number, number[]>;

function PageShell({ children }: { children: React.ReactNode }) {
  return (
    <>
      <Header />
      <EmployeeHeader />
      <SubHeader />
      <div className="min-h-screen bg-gray-50">{children}</div>
      <Footer />
    </>
  );
}

function PageSpinner() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-gray-50">
      <div className="text-center">
        <div className="mx-auto mb-4 h-12 w-12 animate-spin rounded-full border-b-2 border-teal-600" />
        <p className="text-gray-600">Loading quiz...</p>
      </div>
    </div>
  );
}

function IntroCard({ quiz, onStart }: { quiz: LmsQuiz; onStart: () => void }) {
  return (
    <div className="rounded-xl border border-gray-200 bg-white p-6 text-center shadow-sm">
      <HelpCircle className="mx-auto mb-3 h-12 w-12 text-teal-600" aria-hidden="true" />
      <h1 className="text-xl font-bold text-gray-900">{quiz.quiz.title}</h1>
      {quiz.quiz.description && (
        <p className="mx-auto mt-2 max-w-md text-sm text-gray-600">{quiz.quiz.description}</p>
      )}
      <div className="mx-auto mt-4 flex max-w-xs flex-col gap-2 text-sm text-gray-600">
        <p className="flex items-center justify-between">
          <span>Pass mark</span>
          <span className="font-semibold text-gray-900">{quiz.quiz.pass_percent}%</span>
        </p>
        <p className="flex items-center justify-between">
          <span>Attempts left</span>
          <span className="font-semibold text-gray-900">{quiz.attempts_left}</span>
        </p>
      </div>
      <button
        type="button"
        onClick={onStart}
        disabled={quiz.attempts_left <= 0}
        className="mt-6 inline-flex items-center gap-2 rounded-lg bg-teal-600 px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-500 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
      >
        <ClipboardList className="h-4 w-4" aria-hidden="true" />
        {quiz.status === 'in_progress' ? 'Resume Quiz' : 'Start Quiz'}
      </button>
      {quiz.attempts_left <= 0 && (
        <p className="mt-3 text-xs font-medium text-red-600">No attempts left for this quiz.</p>
      )}
    </div>
  );
}

function ResultView({
  result,
  quizTitle,
  onRetake,
}: {
  result: LmsQuizSubmitResult;
  quizTitle: string;
  onRetake: () => void;
}) {
  return (
    <div className="space-y-6">
      <div
        className={`rounded-xl border p-6 text-center shadow-sm ${
          result.passed ? 'border-green-200 bg-green-50' : 'border-amber-200 bg-amber-50'
        }`}
      >
        <Award
          className={`mx-auto mb-3 h-12 w-12 ${result.passed ? 'text-green-600' : 'text-amber-600'}`}
          aria-hidden="true"
        />
        <h1 className="text-xl font-bold text-gray-900">{quizTitle}</h1>
        <p
          className={`mt-1 text-3xl font-extrabold ${
            result.passed ? 'text-green-700' : 'text-amber-700'
          }`}
        >
          {result.score_percent}%
        </p>
        <p className="mt-1 text-sm text-gray-600">
          {result.score} / {result.total_questions} correct
        </p>
        <span
          className={`mt-3 inline-block rounded-full px-3 py-1 text-xs font-semibold text-white ${
            result.passed ? 'bg-green-600' : 'bg-amber-600'
          }`}
        >
          {result.passed ? 'Passed' : 'Not passed'}
        </span>
        {result.attempts_left > 0 && (
          <p className="mt-3 text-sm text-gray-500">
            {result.attempts_left} attempt{result.attempts_left === 1 ? '' : 's'} left
          </p>
        )}
      </div>

      {result.feedback.length > 0 && (
        <div className="space-y-3">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-gray-500">Feedback</h2>
          {result.feedback.map((f) => (
            <div
              key={f.question_id}
              className={`rounded-lg border p-4 ${
                f.correct ? 'border-green-200 bg-green-50' : 'border-red-200 bg-red-50'
              }`}
            >
              <div className="flex items-center gap-2 text-sm font-semibold">
                {f.correct ? (
                  <CheckCircle2 className="h-4 w-4 text-green-600" aria-hidden="true" />
                ) : (
                  <XCircle className="h-4 w-4 text-red-600" aria-hidden="true" />
                )}
                <span className={f.correct ? 'text-green-800' : 'text-red-800'}>
                  {f.correct ? 'Correct' : 'Incorrect'}
                </span>
              </div>
              {f.explanation && <p className="mt-1 text-sm text-gray-700">{f.explanation}</p>}
            </div>
          ))}
        </div>
      )}

      {!result.passed && result.attempts_left > 0 && (
        <div className="text-center">
          <button
            type="button"
            onClick={onRetake}
            className="inline-flex items-center gap-2 rounded-lg bg-teal-600 px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-500 focus:ring-offset-2"
          >
            Retake Quiz
          </button>
        </div>
      )}
    </div>
  );
}

export default function QuizPage() {
  const params = useParams();
  const rawSlug = Array.isArray(params?.slug) ? params.slug[0] : params?.slug;
  const slug = rawSlug ?? '';
  const quizId = Number(params?.quizId);
  const router = useRouter();
  const { isAuthenticated, isLoading: isAuthLoading } = useAuth();

  const [course, setCourse] = useState<LmsCourseDetail | null>(null);
  const [quiz, setQuiz] = useState<LmsQuiz | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<ApiError | null>(null);

  const [attempt, setAttempt] = useState<LmsQuizStartResult | null>(null);
  const [answers, setAnswers] = useState<Answers>({});
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<LmsQuizSubmitResult | null>(null);

  useEffect(() => {
    if (!isAuthLoading && !isAuthenticated) {
      router.replace('/login');
    }
  }, [isAuthLoading, isAuthenticated, router]);

  useEffect(() => {
    if (!slug || !Number.isFinite(quizId) || !isAuthenticated) return;
    let active = true;
    setLoading(true);
    catalogApi
      .getCourseDetail(slug)
      .then(async (detail) => {
        const quizzes = await studentApi.getQuizzes(detail.id);
        if (!active) return;
        setCourse(detail);
        const found = quizzes.find((q) => q.quiz.id === quizId) ?? null;
        setQuiz(found);
        if (!found) {
          setError({ message: 'Quiz not found.' });
          return;
        }
        if (found.status === 'passed') {
          const attempts = await studentApi.getQuizAttempts(quizId).catch(() => null);
          const last = attempts?.data?.[0];
          if (active && last) {
            setResult({
              attempt: last,
              score: last.score,
              total_questions: last.total_questions,
              score_percent: last.score_percent,
              passed: true,
              feedback: [],
              attempts_left: found.attempts_left,
            });
          }
        }
        setError(null);
      })
      .catch((err) => {
        if (!active) return;
        logger.error('Quiz load failed:', err);
        const e = err as { code?: string; status?: number; message?: string };
        if (e.code === 'lms_not_enrolled' || e.status === 403) {
          router.replace(`/courses/${slug}`);
          return;
        }
        setError({
          message: e.message ?? 'Failed to load quiz.',
          status: e.status,
          code: e.code,
        });
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [slug, quizId, isAuthenticated, router]);

  const start = async () => {
    try {
      const res = await studentApi.startQuiz(quizId);
      setAttempt(res);
      setAnswers({});
      setResult(null);
      toast.success('Quiz started — good luck!');
    } catch (err) {
      logger.error('Quiz start failed:', err);
      toast.error((err as { message?: string })?.message ?? 'Could not start quiz.');
    }
  };

  const toggleOption = (questionId: number, optionId: number, multiple: boolean) => {
    setAnswers((prev) => {
      const current = prev[questionId] ?? [];
      if (multiple) {
        const next = current.includes(optionId)
          ? current.filter((id) => id !== optionId)
          : [...current, optionId];
        return { ...prev, [questionId]: next };
      }
      return { ...prev, [questionId]: [optionId] };
    });
  };

  const submit = async () => {
    if (!attempt) return;
    if (attempt.questions.some((q) => (answers[q.id] ?? []).length === 0)) {
      toast.error('Please answer every question before submitting.');
      return;
    }
    setSubmitting(true);
    try {
      const res = await studentApi.submitQuiz(quizId, {
        attempt_id: attempt.attempt.id,
        answers: Object.entries(answers).map(([questionId, option_ids]) => ({
          question_id: Number(questionId),
          option_ids,
        })),
      });
      setResult(res);
      toast.success(res.passed ? 'Quiz passed!' : 'Quiz submitted.');
    } catch (err) {
      logger.error('Quiz submit failed:', err);
      toast.error((err as { message?: string })?.message ?? 'Could not submit quiz.');
    } finally {
      setSubmitting(false);
    }
  };

  const submitButton = (
    <button
      type="submit"
      disabled={submitting}
      className="inline-flex items-center gap-2 rounded-lg bg-teal-600 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-500 focus:ring-offset-2 disabled:opacity-60"
    >
      {submitting && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
      Submit Quiz
    </button>
  );

  if (isAuthLoading || !isAuthenticated) {
    return <PageSpinner />;
  }

  return (
    <PageShell>
      <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6 lg:px-8">
        <Breadcrumb
          className="mb-4"
          items={[
            { name: 'My Courses', href: '/my-courses' },
            ...(course ? [{ name: course.title, href: `/courses/${course.slug}` }] : []),
            { name: quiz?.quiz.title ?? 'Quiz', current: true },
          ]}
        />

        {loading ? (
          <SectionLoading message="Loading quiz..." />
        ) : error ? (
          <div className="rounded-xl border border-red-200 bg-red-50 p-6 text-center">
            <p className="text-sm text-red-700">{error.message}</p>
            <a
              href={course ? `/courses/${course.slug}` : `/courses/${slug}`}
              className="mt-3 inline-block text-sm font-semibold text-teal-700 hover:underline"
            >
              Back to course
            </a>
          </div>
        ) : result ? (
          <ResultView
            result={result}
            quizTitle={quiz?.quiz.title ?? 'Quiz'}
            onRetake={() => void start()}
          />
        ) : attempt ? (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void submit();
            }}
            className="space-y-6"
          >
            <div className="flex items-center justify-between gap-3">
              <h1 className="flex min-w-0 items-center gap-2 text-xl font-bold text-gray-900">
                <ClipboardList className="h-5 w-5 shrink-0 text-teal-600" aria-hidden="true" />
                <span className="truncate">{quiz?.quiz.title}</span>
              </h1>
              <div className="shrink-0 sm:hidden">{submitButton}</div>
            </div>

            {attempt.questions.map((question, index) => (
              <QuestionField
                key={question.id}
                question={question}
                index={index}
                answers={answers}
                onToggle={toggleOption}
              />
            ))}

            <div className="hidden justify-end sm:flex">{submitButton}</div>
          </form>
        ) : quiz ? (
          <IntroCard quiz={quiz} onStart={() => void start()} />
        ) : null}
      </div>
    </PageShell>
  );
}

function QuestionField({
  question,
  index,
  answers,
  onToggle,
}: {
  question: LmsQuizQuestion;
  index: number;
  answers: Answers;
  onToggle: (questionId: number, optionId: number, multiple: boolean) => void;
}) {
  const multiple = question.type === 'multiple';
  const groupName = multiple ? `q-${question.id}` : `q-${question.id}-single`;

  return (
    <fieldset className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
      <legend className="sr-only">{`Question ${index + 1}`}</legend>
      <div className="mb-3 flex items-start gap-2">
        <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-teal-50 text-xs font-bold text-teal-700">
          {index + 1}
        </span>
        <div>
          <p className="text-sm font-semibold text-gray-900">{question.question}</p>
          <p className="mt-0.5 text-xs text-gray-400">
            {multiple ? 'Select all that apply' : 'Select one answer'}
          </p>
        </div>
      </div>

      <div className="space-y-2 pl-8">
        {question.options.map((option) => {
          const checked = (answers[question.id] ?? []).includes(option.id);
          return (
            <label
              key={option.id}
              className={`flex cursor-pointer items-center gap-3 rounded-lg border px-3 py-2.5 text-sm transition-colors ${
                checked
                  ? 'border-teal-500 bg-teal-50 text-teal-900'
                  : 'border-gray-200 hover:bg-gray-50'
              }`}
            >
              <input
                type={multiple ? 'checkbox' : 'radio'}
                name={groupName}
                checked={checked}
                onChange={() => onToggle(question.id, option.id, multiple)}
                className="h-4 w-4 accent-teal-600"
              />
              {option.option_text}
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
