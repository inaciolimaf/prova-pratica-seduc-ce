"""Three questions from the panel, after the lesson, about what the candidate actually said."""

from api.infra.llm import LLMClient, ask_json
from api.modules.panel.calls.errors import LLM_ERRORS
from api.modules.panel.prompts.builders import questions_prompt
from api.modules.panel.questions.answer import parse_questions
from api.modules.panel.schemas import QuestionDto, QuestionsRequest


async def generate_questions(llm: LLMClient, body: QuestionsRequest) -> list[QuestionDto]:
    return await ask_json(llm, questions_prompt(body), parse_questions, LLM_ERRORS)
