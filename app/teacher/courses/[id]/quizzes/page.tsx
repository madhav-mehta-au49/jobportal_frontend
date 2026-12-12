'use client';

import React, { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import toast from 'react-hot-toast';
import { Plus, Trash2, ChevronDown, ChevronRight, X } from 'lucide-react';
import TeacherLayout from '@/components/lms/TeacherLayout';
import Breadcrumb from '@/components/Breadcrumb';
import { teacherApi } from '@/services/lms';
import type {
  ApiError,
  LmsLesson,
  LmsQuizMeta,
  LmsQuizQuestion,
  LmsQuizQuestionInput,
  LmsQuizType,
} from '@/types/lms';
import {
  ErrorNote,
  StatusBadge,
  btnPrimary,
  btnSecondary,
  btnDanger,
  inputClass,
  labelClass,
  LoadingBlock,
} from '../../../_shared';

type TeacherQuiz = LmsQuizMeta & { questions?: LmsQuizQuestion[] };

interface OptionRow {
  text: string;
  correct: boolean;
}

interface QuestionForm {
  type: LmsQuizType;
  question: string;
  explanation: string;
  options: OptionRow[];
}

const emptyQuestionForm: QuestionForm = {
  type: 'single',
  question: '',
  explanation: '',
  options: [{ text: '', correct: false }, { text: '', correct: false }],
};

const quizTypes: Array<{ value: LmsQuizType; label: string }> = [
  { value: 'single', label: 'Single choice' },
  { value: 'multiple', label: 'Multiple choice' },
  { value: 'true_false', label: 'True / False' },
];

export default function QuizzesPage() {
  const params = useParams();
  const courseId = Number(Array.isArray(params.id) ? params.id[0] : params.id);

  const [quizzes, setQuizzes] = useState<TeacherQuiz[]>([]);
  const [lessons, setLessons] = useState<LmsLesson[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<ApiError | null>(null);

  const [quizForm, setQuizForm] = useState({
    title: '',
    description: '',
    pass_percent: '60',
    max_attempts: '3',
    lesson_id: '',
    is_published: false,
  });
  const [creatingQuiz, setCreatingQuiz] = useState(false);

  const [expandedQuizId, setExpandedQuizId] = useState<number | null>(null);
  const [questionForm, setQuestionForm] = useState<QuestionForm>(emptyQuestionForm);
  const [addingQuestion, setAddingQuestion] = useState(false);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const [quizRes, lessonRes] = await Promise.all([
        teacherApi.getTeacherQuizzes(courseId),
        teacherApi.getLessons(courseId),
      ]);
      setQuizzes(quizRes as TeacherQuiz[]);
      setLessons((lessonRes ?? []) as LmsLesson[]);
    } catch (err) {
      setError(err as ApiError);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [courseId]);

  const createQuiz = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreatingQuiz(true);
    try {
      await teacherApi.createTeacherQuiz(courseId, {
        title: quizForm.title,
        description: quizForm.description || undefined,
        pass_percent: Number(quizForm.pass_percent) || 60,
        max_attempts: Number(quizForm.max_attempts) || 3,
        lesson_id: quizForm.lesson_id ? Number(quizForm.lesson_id) : undefined,
        is_published: quizForm.is_published,
      });
      toast.success('Quiz created');
      setQuizForm({ title: '', description: '', pass_percent: '60', max_attempts: '3', lesson_id: '', is_published: false });
      await load();
    } catch (err) {
      toast.error((err as ApiError).message || 'Failed to create quiz');
    } finally {
      setCreatingQuiz(false);
    }
  };

  const deleteQuiz = async (quiz: TeacherQuiz) => {
    if (!window.confirm(`Delete quiz "${quiz.title}" and all its questions?`)) return;
    try {
      await teacherApi.deleteTeacherQuiz(courseId, quiz.id);
      toast.success('Quiz deleted');
      if (expandedQuizId === quiz.id) setExpandedQuizId(null);
      await load();
    } catch (err) {
      toast.error((err as ApiError).message || 'Failed to delete quiz');
    }
  };

  const togglePublish = async (quiz: TeacherQuiz) => {
    try {
      await teacherApi.publishTeacherQuiz(courseId, quiz.id, { is_published: !quiz.is_published });
      toast.success(quiz.is_published ? 'Quiz unpublished' : 'Quiz published');
      await load();
    } catch (err) {
      toast.error((err as ApiError).message || 'Failed to update quiz');
    }
  };

  const submitQuestion = async (e: React.FormEvent, quizId: number) => {
    e.preventDefault();
    const body: LmsQuizQuestionInput = {
      type: questionForm.type,
      question: questionForm.question,
      explanation: questionForm.explanation || undefined,
      options: questionForm.options
        .filter((o) => o.text.trim())
        .map((o, i) => ({ option_text: o.text.trim(), is_correct: o.correct, position: i + 1 })),
    };
    if (!body.options || body.options.length < 2) {
      toast.error('Add at least two options');
      return;
    }
    setAddingQuestion(true);
    try {
      await teacherApi.createQuizQuestion(courseId, quizId, body);
      toast.success('Question added');
      setQuestionForm(emptyQuestionForm);
      await load();
    } catch (err) {
      toast.error((err as ApiError).message || 'Failed to add question');
    } finally {
      setAddingQuestion(false);
    }
  };

  const deleteQuestion = async (quizId: number, question: LmsQuizQuestion) => {
    if (!window.confirm(`Delete question "${question.question}"?`)) return;
    try {
      await teacherApi.deleteQuizQuestion(courseId, quizId, question.id);
      toast.success('Question deleted');
      await load();
    } catch (err) {
      toast.error((err as ApiError).message || 'Failed to delete question');
    }
  };

  const handleQuestionTypeChange = (type: LmsQuizType) => {
    setQuestionForm((f) => {
      const options =
        type === 'true_false' && f.options.length < 2
          ? [
              { text: 'True', correct: false },
              { text: 'False', correct: false },
            ]
          : f.options;
      return { ...f, type, options };
    });
  };

  return (
    <TeacherLayout title="Quizzes" subtitle="Build quizzes for your course">
      <Breadcrumb
        className="mb-6"
        items={[
          { name: 'Courses', href: '/teacher/courses' },
          { name: `Course ${courseId}`, href: `/teacher/courses/${courseId}` },
          { name: 'Quizzes', current: true },
        ]}
      />

      {error && <ErrorNote error={error} />}
      {loading && !quizzes.length && <LoadingBlock label="Loading quizzes…" />}

      <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
        {/* Quiz list */}
        <div className="space-y-4">
          {!loading && quizzes.length === 0 && (
            <div className="rounded-xl border border-gray-200 bg-white p-8 text-center shadow-sm">
              <p className="text-sm text-gray-600">No quizzes yet. Create one to assess your students.</p>
            </div>
          )}

          {quizzes.map((quiz) => {
            const isOpen = expandedQuizId === quiz.id;
            const questions = quiz.questions ?? [];
            return (
              <div key={quiz.id} className="rounded-xl border border-gray-200 bg-white shadow-sm">
                <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
                  <button
                    type="button"
                    onClick={() => setExpandedQuizId(isOpen ? null : quiz.id)}
                    className="flex items-center gap-2 text-left"
                    aria-expanded={isOpen}
                  >
                    {isOpen ? <ChevronDown className="h-4 w-4 text-gray-400" /> : <ChevronRight className="h-4 w-4 text-gray-400" />}
                    <span className="text-sm font-semibold text-gray-900">{quiz.title}</span>
                    <span className="text-xs text-gray-500">({questions.length} questions)</span>
                  </button>
                  <div className="flex items-center gap-2">
                    <StatusBadge status={quiz.is_published ? 'published' : 'draft'} />
                    <button
                      type="button"
                      onClick={() => togglePublish(quiz)}
                      className="rounded-md bg-teal-50 px-2 py-1 text-xs font-medium text-teal-700 hover:bg-teal-100"
                    >
                      {quiz.is_published ? 'Unpublish' : 'Publish'}
                    </button>
                    <button
                      type="button"
                      aria-label={`Delete quiz ${quiz.title}`}
                      onClick={() => deleteQuiz(quiz)}
                      className="rounded p-1 text-red-500 hover:bg-red-100"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                {isOpen && (
                  <div className="border-t border-gray-100 px-5 py-4">
                    <p className="mb-4 text-xs text-gray-500">
                      Pass {quiz.pass_percent}% · max {quiz.max_attempts} attempts
                      {quiz.lesson_id ? ` · lesson #${quiz.lesson_id}` : ' · course-level'}
                    </p>

                    <ul className="space-y-2">
                      {questions.length === 0 && <li className="text-sm text-gray-500">No questions yet.</li>}
                      {questions.map((question) => (
                        <li key={question.id} className="rounded-md border border-gray-200 p-3">
                          <div className="flex items-start justify-between gap-3">
                            <div className="min-w-0">
                              <p className="text-sm font-medium text-gray-900">
                                {question.position}. {question.question}
                              </p>
                              <p className="mt-0.5 text-xs text-gray-500">Type: {question.type}</p>
                              {question.options.length > 0 && (
                                <ul className="mt-2 space-y-1">
                                  {question.options.map((opt) => (
                                    <li key={opt.id} className="text-xs text-gray-600">
                                      {opt.option_text}
                                    </li>
                                  ))}
                                </ul>
                              )}
                            </div>
                            <button
                              type="button"
                              aria-label={`Delete question ${question.question}`}
                              onClick={() => deleteQuestion(quiz.id, question)}
                              className="rounded p-1 text-red-500 hover:bg-red-100"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        </li>
                      ))}
                    </ul>

                    {/* Add question form */}
                    <form
                      onSubmit={(e) => submitQuestion(e, quiz.id)}
                      className="mt-4 space-y-4 rounded-lg border border-gray-200 bg-gray-50 p-4"
                    >
                      <h5 className="text-sm font-semibold text-gray-900">Add question</h5>
                      <div>
                        <label htmlFor={`q-type-${quiz.id}`} className={labelClass}>
                          Question type
                        </label>
                        <select
                          id={`q-type-${quiz.id}`}
                          value={questionForm.type}
                          onChange={(e) => handleQuestionTypeChange(e.target.value as LmsQuizType)}
                          className={inputClass}
                        >
                          {quizTypes.map((t) => (
                            <option key={t.value} value={t.value}>
                              {t.label}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label htmlFor={`q-text-${quiz.id}`} className={labelClass}>
                          Question
                        </label>
                        <textarea
                          id={`q-text-${quiz.id}`}
                          value={questionForm.question}
                          onChange={(e) => setQuestionForm((f) => ({ ...f, question: e.target.value }))}
                          rows={2}
                          className={inputClass}
                          required
                        />
                      </div>
                      <div>
                        <label htmlFor={`q-expl-${quiz.id}`} className={labelClass}>
                          Explanation <span className="text-gray-400">(shown after answering)</span>
                        </label>
                        <textarea
                          id={`q-expl-${quiz.id}`}
                          value={questionForm.explanation}
                          onChange={(e) => setQuestionForm((f) => ({ ...f, explanation: e.target.value }))}
                          rows={2}
                          className={inputClass}
                        />
                      </div>

                      <fieldset>
                        <legend className={labelClass}>Options (mark the correct answer)</legend>
                        <div className="space-y-2">
                          {questionForm.options.map((opt, idx) => (
                            <div key={idx} className="flex items-center gap-2">
                              <input
                                type="checkbox"
                                aria-label={`Correct option ${idx + 1}`}
                                checked={opt.correct}
                                onChange={(e) =>
                                  setQuestionForm((f) => {
                                    const options = f.options.map((o, i) =>
                                      i === idx
                                        ? { ...o, correct: e.target.checked }
                                        : f.type === 'single' || f.type === 'true_false'
                                          ? o
                                          : o
                                    );
                                    return { ...f, options };
                                  })
                                }
                                className="h-4 w-4 rounded accent-teal-600"
                              />
                              <input
                                type="text"
                                value={opt.text}
                                onChange={(e) =>
                                  setQuestionForm((f) => ({
                                    ...f,
                                    options: f.options.map((o, i) => (i === idx ? { ...o, text: e.target.value } : o)),
                                  }))
                                }
                                className={inputClass}
                                placeholder={`Option ${idx + 1}`}
                              />
                              <button
                                type="button"
                                aria-label={`Remove option ${idx + 1}`}
                                onClick={() =>
                                  setQuestionForm((f) => ({ ...f, options: f.options.filter((_, i) => i !== idx) }))
                                }
                                className="rounded p-1 text-red-500 hover:bg-red-100"
                                disabled={questionForm.options.length <= 2}
                              >
                                <X className="h-4 w-4" />
                              </button>
                            </div>
                          ))}
                        </div>
                        <button
                          type="button"
                          onClick={() => setQuestionForm((f) => ({ ...f, options: [...f.options, { text: '', correct: false }] }))}
                          className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-teal-600 hover:underline"
                        >
                          <Plus className="h-3.5 w-3.5" />
                          Add option
                        </button>
                      </fieldset>

                      <div className="flex justify-end">
                        <button type="submit" disabled={addingQuestion || !questionForm.question.trim()} className={btnPrimary}>
                          {addingQuestion ? 'Adding…' : 'Add Question'}
                        </button>
                      </div>
                    </form>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Create quiz form */}
        <form onSubmit={createQuiz} className="h-fit rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
          <h3 className="mb-4 text-sm font-semibold text-gray-900">Create quiz</h3>
          <div className="space-y-3">
            <div>
              <label htmlFor="quiz-title" className={labelClass}>
                Title
              </label>
              <input
                id="quiz-title"
                type="text"
                value={quizForm.title}
                onChange={(e) => setQuizForm((f) => ({ ...f, title: e.target.value }))}
                className={inputClass}
                required
                placeholder="e.g. Module 1 Assessment"
              />
            </div>
            <div>
              <label htmlFor="quiz-desc" className={labelClass}>
                Description <span className="text-gray-400">(optional)</span>
              </label>
              <textarea
                id="quiz-desc"
                value={quizForm.description}
                onChange={(e) => setQuizForm((f) => ({ ...f, description: e.target.value }))}
                rows={2}
                className={inputClass}
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="pass-percent" className={labelClass}>
                  Pass %
                </label>
                <input
                  id="pass-percent"
                  type="number"
                  min="1"
                  max="100"
                  value={quizForm.pass_percent}
                  onChange={(e) => setQuizForm((f) => ({ ...f, pass_percent: e.target.value }))}
                  className={inputClass}
                />
              </div>
              <div>
                <label htmlFor="max-attempts" className={labelClass}>
                  Max attempts
                </label>
                <input
                  id="max-attempts"
                  type="number"
                  min="1"
                  value={quizForm.max_attempts}
                  onChange={(e) => setQuizForm((f) => ({ ...f, max_attempts: e.target.value }))}
                  className={inputClass}
                />
              </div>
            </div>
            <div>
              <label htmlFor="quiz-lesson" className={labelClass}>
                Attach to lesson <span className="text-gray-400">(optional)</span>
              </label>
              <select
                id="quiz-lesson"
                value={quizForm.lesson_id}
                onChange={(e) => setQuizForm((f) => ({ ...f, lesson_id: e.target.value }))}
                className={inputClass}
              >
                <option value="">Course-level quiz</option>
                {lessons.map((lesson) => (
                  <option key={lesson.id} value={lesson.id}>
                    {lesson.title}
                  </option>
                ))}
              </select>
            </div>
            <label className="flex items-center gap-2 text-sm text-gray-700">
              <input
                type="checkbox"
                checked={quizForm.is_published}
                onChange={(e) => setQuizForm((f) => ({ ...f, is_published: e.target.checked }))}
                className="h-4 w-4 rounded accent-teal-600"
              />
              Publish immediately
            </label>
            <button type="submit" disabled={creatingQuiz || !quizForm.title.trim()} className={`${btnPrimary} w-full`}>
              {creatingQuiz ? 'Creating…' : 'Create Quiz'}
            </button>
          </div>
        </form>
      </div>
    </TeacherLayout>
  );
}
