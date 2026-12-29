import type { LearningQuizQuestion } from '../patterns/learningEntry';

export function QuizFeedback({ question, selected, correct }: {
  question: LearningQuizQuestion;
  selected: number;
  correct: boolean;
}) {
  return (
    <div key={question.id} className="w-full text-[13px] leading-relaxed">
      <p role="status">
        <strong>{correct ? 'Richtig. ' : 'Noch nicht ganz. Tipp · '}</strong>
        {correct ? question.explanation : question.feedback?.[selected] ?? question.hint}
      </p>
      {!correct && (
        <details className="mt-2">
          <summary className="cursor-pointer underline underline-offset-4">Lösung und Begründung anzeigen</summary>
          <p><strong>{question.options[question.correctIndex]}</strong></p>
          <p>{question.explanation}</p>
        </details>
      )}
    </div>
  );
}
