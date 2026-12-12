'use client';
import React, { useState } from 'react';
import { DynamicListForm } from '@/components/resume-builder/common/DynamicListForm';
import { ResumeRichTextEditor } from '@/components/resume-builder/common/ResumeRichTextEditor';
import type { Skill, Language, Project } from '@/types/resume-builder';

interface SkillsStepProps {
  skills: Skill[];
  technologies: string[];
  projects: Project[];
  languages: Language[];
  onSkillsChange: (skills: Skill[]) => void;
  onTechnologiesChange: (technologies: string[]) => void;
  onProjectsChange: (projects: Project[]) => void;
  onLanguagesChange: (languages: Language[]) => void;
}

const LEVELS = ['beginner', 'intermediate', 'advanced', 'expert'] as const;
const PROFICIENCIES = ['native', 'fluent', 'intermediate', 'basic'] as const;

export function SkillsStep({
  skills,
  technologies,
  projects,
  languages,
  onSkillsChange,
  onTechnologiesChange,
  onProjectsChange,
  onLanguagesChange,
}: SkillsStepProps) {
  const [skillInput, setSkillInput] = useState('');
  const [skillError, setSkillError] = useState('');
  const [techInput, setTechInput] = useState('');

  const addTechnology = () => {
    const name = techInput.trim();
    if (!name) return;
    if (technologies.some((t) => t.toLowerCase() === name.toLowerCase())) return;
    onTechnologiesChange([...technologies, name]);
    setTechInput('');
  };

  const removeTechnology = (name: string) => {
    onTechnologiesChange(technologies.filter((t) => t !== name));
  };

  const addSkill = () => {
    const name = skillInput.trim();
    if (!name) {
      setSkillError('Please enter a skill name');
      return;
    }
    if (skills.some((s) => s.name?.toLowerCase() === name.toLowerCase())) {
      setSkillError('This skill has already been added');
      return;
    }
    onSkillsChange([
      ...skills,
      { id: `skill_${Date.now()}`, name, level: 'intermediate' },
    ]);
    setSkillInput('');
    setSkillError('');
  };

  const removeSkill = (id?: string) => {
    onSkillsChange(skills.filter((s) => s.id !== id));
  };

  const updateSkillLevel = (id: string | undefined, level: Skill['level']) => {
    onSkillsChange(
      skills.map((s) => (s.id === id ? { ...s, level } : s))
    );
  };

  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-xl font-semibold text-gray-900 mb-1">Skills</h2>
        <p className="text-sm text-gray-500 mb-4">
          Add your professional skills and rate your proficiency.
        </p>

        <div className="flex gap-2 mb-4">
          <div className="flex-1">
            <label htmlFor="skill_input" className="sr-only">
              Add a skill
            </label>
            <input
              id="skill_input"
              type="text"
              value={skillInput}
              onChange={(e) => {
                setSkillInput(e.target.value);
                if (skillError) setSkillError('');
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  addSkill();
                }
              }}
              aria-describedby={skillError ? 'skill_input_error' : undefined}
              aria-invalid={!!skillError}
              placeholder="Type a skill and press Enter (e.g., JavaScript, Python, Project Management)"
              className="w-full px-3 py-2 text-sm border border-gray-300 rounded-[var(--radius-sm)] focus:outline-none focus:ring-2 focus:ring-teal-500"
            />
            {skillError && (
              <p id="skill_input_error" role="alert" className="text-xs text-red-500 mt-1">
                {skillError}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={addSkill}
            className="px-4 py-2 text-sm font-medium text-white bg-teal-600 rounded-[var(--radius-sm)] hover:bg-teal-700"
          >
            Add
          </button>
        </div>

        {skills.length === 0 ? (
          <div className="text-center py-8 bg-gray-50 rounded-[var(--radius)] border-2 border-dashed border-gray-200">
            <p className="text-sm text-gray-500">
              No skills added yet. Type a skill above and press Enter.
            </p>
          </div>
        ) : (
          <div className="flex flex-wrap gap-2">
            {skills.map((skill) => (
              <div
                key={skill.id}
                className="flex items-center gap-2 bg-white border border-gray-200 rounded-full px-3 py-1.5 text-sm"
              >
                <span className="font-medium text-gray-700">{skill.name}</span>
                <select
                  value={skill.level}
                  onChange={(e) =>
                    updateSkillLevel(
                      skill.id,
                      e.target.value as Skill['level']
                    )
                  }
                  className="text-xs border-0 bg-transparent text-gray-500 focus:outline-none focus:ring-0 cursor-pointer"
                  aria-label={`${skill.name} proficiency level`}
                >
                  {LEVELS.map((l) => (
                    <option key={l} value={l}>
                      {l}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() => removeSkill(skill.id)}
                  className="text-red-400 hover:text-red-600 ml-1"
                  aria-label={`Remove ${skill.name}`}
                >
                  ✕
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      <div>
        <h2 className="text-xl font-semibold text-gray-900 mb-1">Stack &amp; Tools</h2>
        <p className="text-sm text-gray-500 mb-4">
          Add the frameworks, platforms, and tools you use (e.g., Kafka, Terraform, Kubernetes, Redis).
        </p>

        <div className="flex gap-2 mb-4">
          <div className="flex-1">
            <label htmlFor="tech_input" className="sr-only">
              Add a technology
            </label>
            <input
              id="tech_input"
              type="text"
              value={techInput}
              onChange={(e) => setTechInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  addTechnology();
                }
              }}
              placeholder="Type a technology and press Enter (e.g., Kafka, Terraform, Kubernetes)"
              className="w-full px-3 py-2 text-sm border border-gray-300 rounded-[var(--radius-sm)] focus:outline-none focus:ring-2 focus:ring-teal-500"
            />
          </div>
          <button
            type="button"
            onClick={addTechnology}
            className="px-4 py-2 text-sm font-medium text-white bg-teal-600 rounded-[var(--radius-sm)] hover:bg-teal-700"
          >
            Add
          </button>
        </div>

        {technologies.length === 0 ? (
          <div className="text-center py-6 bg-gray-50 rounded-[var(--radius)] border-2 border-dashed border-gray-200">
            <p className="text-sm text-gray-500">
              No technologies added yet. Type a tool or framework above and press Enter.
            </p>
          </div>
        ) : (
          <div className="flex flex-wrap gap-2">
            {technologies.map((tech) => (
              <div
                key={tech}
                className="flex items-center gap-2 bg-white border border-gray-200 rounded-md px-3 py-1.5 text-sm"
              >
                <span className="font-mono font-medium text-teal-700">{tech}</span>
                <button
                  type="button"
                  onClick={() => removeTechnology(tech)}
                  className="text-red-400 hover:text-red-600 ml-1"
                  aria-label={`Remove ${tech}`}
                >
                  ✕
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      <div>
        <h2 className="text-xl font-semibold text-gray-900 mb-1">Languages</h2>
        <p className="text-sm text-gray-500 mb-6">
          Add languages you speak (optional).
        </p>
        <DynamicListForm
          items={languages}
          onChange={onLanguagesChange}
          createItem={(): Language => ({
            id: `lang_${Date.now()}`,
            name: '',
            proficiency: 'intermediate',
          })}
          addButtonLabel="Add Language"
          itemTitle={(item) => item.name || 'New Language'}
          renderItem={(item, index, { onUpdate }) => (
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor={`language_name_${index}`}
                  className="block text-xs font-medium text-gray-600 mb-1"
                >
                  Language
                </label>
                <input
                  id={`language_name_${index}`}
                  type="text"
                  value={item.name || ''}
                  onChange={(e) =>
                    onUpdate({ ...item, name: e.target.value })
                  }
                  className="w-full px-3 py-2 text-sm border border-gray-300 rounded-[var(--radius-sm)] focus:outline-none focus:ring-2 focus:ring-teal-500"
                  placeholder="English"
                />
              </div>
              <div>
                <label
                  htmlFor={`language_proficiency_${index}`}
                  className="block text-xs font-medium text-gray-600 mb-1"
                >
                  Proficiency
                </label>
                <select
                  id={`language_proficiency_${index}`}
                  value={item.proficiency || 'intermediate'}
                  onChange={(e) =>
                    onUpdate({
                      ...item,
                      proficiency: e.target.value as Language['proficiency'],
                    })
                  }
                  className="w-full px-3 py-2 text-sm border border-gray-300 rounded-[var(--radius-sm)] focus:outline-none focus:ring-2 focus:ring-teal-500"
                >
                  {PROFICIENCIES.map((p) => (
                    <option key={p} value={p}>
                      {p.charAt(0).toUpperCase() + p.slice(1)}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          )}
        />
      </div>
    <div>
        <h2 className="text-xl font-semibold text-gray-900 mb-1">Projects</h2>
        <p className="text-sm text-gray-500 mb-6">
          Showcase your projects, GitHub repos, or live links — great for freshers and portfolio work.
        </p>
        <DynamicListForm
          items={projects}
          onChange={onProjectsChange}
          createItem={(): Project => ({
            id: `proj_${Date.now()}`,
            name: '',
            link: '',
            description: '',
          })}
          addButtonLabel="Add Project"
          itemTitle={(item) => item.name || 'New Project'}
          renderItem={(item, index, { onUpdate }) => (
            <div className="space-y-3">
              <div>
                <label htmlFor={`project_name_${index}`} className="block text-xs font-medium text-gray-600 mb-1">
                  Project Name
                </label>
                <input
                  id={`project_name_${index}`}
                  type="text"
                  value={item.name || ''}
                  onChange={(e) => onUpdate({ ...item, name: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-gray-300 rounded-[var(--radius-sm)] focus:outline-none focus:ring-2 focus:ring-teal-500"
                  placeholder="E-commerce Platform"
                />
              </div>
              <div>
                <label htmlFor={`project_link_${index}`} className="block text-xs font-medium text-gray-600 mb-1">
                  Project Link (GitHub / Live URL)
                </label>
                <input
                  id={`project_link_${index}`}
                  type="url"
                  value={item.link || ''}
                  onChange={(e) => onUpdate({ ...item, link: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-gray-300 rounded-[var(--radius-sm)] focus:outline-none focus:ring-2 focus:ring-teal-500"
                  placeholder="https://github.com/yourname/project"
                />
              </div>
              <div>
                <label htmlFor={`project_description_${index}`} className="block text-xs font-medium text-gray-600 mb-1">
                  Description
                </label>
                <ResumeRichTextEditor
                  value={item.description || ''}
                  onChange={(val) => onUpdate({ ...item, description: val })}
                  placeholder="Briefly describe the project, your role, and technologies used."
                  height="90px"
                />
              </div>
            </div>
          )}
        />
      </div>
    </div>
  );
}
