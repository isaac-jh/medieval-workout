import { randomInt } from 'node:crypto';
import { z } from 'zod';
import { generateJson, NICKNAME_MODEL } from './gemini.ts';

const pick = <T>(list: readonly T[]): T => list[randomInt(list.length)]!;
const FIRST = ['아길레아', '세라피나', '이졸데', '로데릭', '가웨인', '엘레오노르', '발타자르', '모르가나', '테오도릭', '브륀힐트'];
const LINK = ['반', '폰', '드', '오브'];
const LAST = ['레온하르트', '윈터미어', '블랙우드', '아이젠베르크', '스톰하펜', '로젠크란츠', '애쉬포드', '드라켄펠스'];
const MOODS = ['기사 가문', '북방의 전사', '숲의 궁수', '방랑 마법사', '왕국의 귀족', '용 사냥꾼', '성직자', '대장장이 명가'];

const Reply = z.object({ nickname: z.string().trim().min(2).max(20).regex(/^[가-힣 ]+$/) });

export async function suggestNickname(): Promise<string> {
  try {
    const reply = await generateJson(
      NICKNAME_MODEL,
      `중세 판타지 세계관의 영어식 이름을 한글 표기로 하나만 만들어줘. 형식 예시: "아길레아 반 레온하르트" (예시는 그대로 쓰지 말 것).
분위기: ${pick(MOODS)}. 이름의 첫 글자는 "${pick([...'가나다라마바사아자카타파하'])}" 계열 소리로 시작. 한글과 공백만 사용하고 공백 포함 16자 이내.`,
      { type: 'OBJECT', properties: { nickname: { type: 'STRING' } }, required: ['nickname'] },
      { timeoutMs: 8000, temperature: 1.4 },
    );
    return Reply.parse(reply).nickname;
  } catch (err) {
    console.warn('nickname fallback:', (err as Error).message.slice(0, 200));
    return `${pick(FIRST)} ${pick(LINK)} ${pick(LAST)}`;
  }
}
