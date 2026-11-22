<?php

namespace Tests\Unit;

use App\Services\QuizEngine;
use App\Services\QuizPublic;
use Tests\TestCase;

class QuizEngineTest extends TestCase
{
    public function test_empty_questions_returns_zero_scores(): void
    {
        $res = QuizEngine::evaluate([], []);
        $this->assertSame(0, $res['totalEarnedPoints']);
        $this->assertSame(0, $res['maxPossiblePoints']);
        $this->assertSame(0, $res['percentage']);
        $this->assertSame([], $res['detailedResults']);
    }

    public function test_single_choice_question_evaluates_correctly_including_edge_cases(): void
    {
        $questions = [
            [
                'id' => 'q1',
                'type' => 'SINGLE_CHOICE',
                'points' => 10,
                'payload' => [
                    'options' => [
                        ['id' => 'o1', 'isCorrect' => true],
                        ['id' => 'o2', 'isCorrect' => false],
                    ],
                ],
            ],
        ];

        // Correct answer
        $res = QuizEngine::evaluate($questions, ['q1' => ['selectedOptionIds' => ['o1']]]);
        $this->assertSame(10, $res['totalEarnedPoints']);
        $this->assertSame(10, $res['maxPossiblePoints']);
        $this->assertSame(100, $res['percentage']);
        $this->assertTrue($res['detailedResults'][0]['isCorrect']);

        // Incorrect answer
        $res = QuizEngine::evaluate($questions, ['q1' => ['selectedOptionIds' => ['o2']]]);
        $this->assertSame(0, $res['totalEarnedPoints']);
        $this->assertSame(0, $res['percentage']);
        $this->assertFalse($res['detailedResults'][0]['isCorrect']);

        // Multiple selected when only one is correct -> 0
        $resMulti = QuizEngine::evaluate($questions, ['q1' => ['selectedOptionIds' => ['o1', 'o2']]]);
        $this->assertSame(0, $resMulti['totalEarnedPoints']);

        // Missing answer / malformed non-array / non-string items -> 0 without crash
        $this->assertSame(0, QuizEngine::evaluate($questions, [])['totalEarnedPoints']);
        $this->assertSame(0, QuizEngine::evaluate($questions, ['q1' => 'o1'])['totalEarnedPoints']);
        $this->assertSame(0, QuizEngine::evaluate($questions, ['q1' => ['selectedOptionIds' => [123]]])['totalEarnedPoints']);
        $this->assertSame(0, QuizEngine::evaluate($questions, ['q1' => ['selectedOptionIds' => ['a' => 'o1']]])['totalEarnedPoints']);
    }

    public function test_multiple_choice_question_evaluates_correctly_regardless_of_order(): void
    {
        $questions = [
            [
                'id' => 'q1',
                'type' => 'MULTIPLE_CHOICE',
                'points' => 20,
                'payload' => [
                    'options' => [
                        ['id' => 'o1', 'isCorrect' => true],
                        ['id' => 'o2', 'isCorrect' => false],
                        ['id' => 'o3', 'isCorrect' => true],
                    ],
                ],
            ],
        ];

        // Partially correct is not enough (no partial points)
        $res = QuizEngine::evaluate($questions, ['q1' => ['selectedOptionIds' => ['o1']]]);
        $this->assertSame(0, $res['totalEarnedPoints']);
        $this->assertFalse($res['detailedResults'][0]['isCorrect']);

        // Extra wrong option -> 0
        $resExtra = QuizEngine::evaluate($questions, ['q1' => ['selectedOptionIds' => ['o1', 'o2', 'o3']]]);
        $this->assertSame(0, $resExtra['totalEarnedPoints']);

        // Completely correct in reverse order -> full points
        $res = QuizEngine::evaluate($questions, ['q1' => ['selectedOptionIds' => ['o3', 'o1']]]);
        $this->assertSame(20, $res['totalEarnedPoints']);
        $this->assertSame(100, $res['percentage']);
        $this->assertTrue($res['detailedResults'][0]['isCorrect']);
    }

    public function test_open_answer_question_handles_case_sensitivity_unicode_and_numeric_strings(): void
    {
        $questions = [
            [
                'id' => 'q1',
                'type' => 'OPEN_ANSWER',
                'points' => 5,
                'payload' => [
                    'correctAnswers' => ['php', 'laravel', 'Эльбрус'],
                    'caseSensitive' => false,
                ],
            ],
            [
                'id' => 'q2',
                'type' => 'OPEN_ANSWER',
                'points' => 10,
                'payload' => [
                    'correctAnswers' => ['StrictCase', '42'],
                    'caseSensitive' => true,
                ],
            ],
        ];

        // Trims spaces + NBSP and matches case-insensitively including Cyrillic
        $res = QuizEngine::evaluate($questions, [
            'q1' => ['textAnswer' => "\u{00A0} эльбрус \t"],
            'q2' => ['textAnswer' => '42'],
        ]);
        $this->assertSame(15, $res['totalEarnedPoints']);
        $this->assertSame(100, $res['percentage']);

        // Wrong case on case-sensitive question, non-string textAnswer on q1
        $resFail = QuizEngine::evaluate($questions, [
            'q1' => ['textAnswer' => ['php']],
            'q2' => ['textAnswer' => 'strictcase'],
        ]);
        $this->assertSame(0, $resFail['totalEarnedPoints']);
        $this->assertFalse($resFail['detailedResults'][0]['isCorrect']);
        $this->assertFalse($resFail['detailedResults'][1]['isCorrect']);
    }

    public function test_matching_question_evaluates_correctly_and_rejects_duplicates(): void
    {
        $questions = [
            [
                'id' => 'q1',
                'type' => 'MATCHING',
                'points' => 15,
                'payload' => [
                    'matchingPairs' => [
                        ['leftId' => 'l1', 'rightId' => 'r1'],
                        ['leftId' => 'l2', 'rightId' => 'r2'],
                    ],
                ],
            ],
        ];

        $res = QuizEngine::evaluate($questions, [
            'q1' => [
                'matchingAnswers' => [
                    ['leftId' => 'l2', 'rightId' => 'r2'],
                    ['leftId' => 'l1', 'rightId' => 'r1'],
                ],
            ],
        ]);
        $this->assertSame(15, $res['totalEarnedPoints']);
        $this->assertTrue($res['detailedResults'][0]['isCorrect']);

        $resWrong = QuizEngine::evaluate($questions, [
            'q1' => [
                'matchingAnswers' => [
                    ['leftId' => 'l1', 'rightId' => 'r2'],
                    ['leftId' => 'l2', 'rightId' => 'r1'],
                ],
            ],
        ]);
        $this->assertSame(0, $resWrong['totalEarnedPoints']);
        $this->assertFalse($resWrong['detailedResults'][0]['isCorrect']);

        // Duplicate pair instead of missing pair -> 0
        $resDup = QuizEngine::evaluate($questions, [
            'q1' => [
                'matchingAnswers' => [
                    ['leftId' => 'l1', 'rightId' => 'r1'],
                    ['leftId' => 'l1', 'rightId' => 'r1'],
                ],
            ],
        ]);
        $this->assertSame(0, $resDup['totalEarnedPoints']);
    }

    public function test_mixed_questions_percentage_rounding_and_passing_threshold(): void
    {
        $questions = [
            [
                'id' => 'q1',
                'type' => 'SINGLE_CHOICE',
                'points' => 10,
                'payload' => ['options' => [['id' => 'o1', 'isCorrect' => true]]],
            ],
            [
                'id' => 'q2',
                'type' => 'OPEN_ANSWER',
                'points' => 10,
                'payload' => ['correctAnswers' => ['ok'], 'caseSensitive' => false],
            ],
            [
                'id' => 'q3',
                'type' => 'OPEN_ANSWER',
                'points' => 10,
                'payload' => ['correctAnswers' => ['yes'], 'caseSensitive' => false],
            ],
        ];

        $res = QuizEngine::evaluate($questions, [
            'q1' => ['selectedOptionIds' => ['o1']],
            'q2' => ['textAnswer' => 'ok'],
            'q3' => ['textAnswer' => 'no'],
        ]);

        $this->assertSame(20, $res['totalEarnedPoints']);
        $this->assertSame(30, $res['maxPossiblePoints']);
        $this->assertSame(67, $res['percentage']); // round(20/30*100) = 67
        $this->assertFalse($res['percentage'] >= 70);
        $this->assertTrue($res['percentage'] >= 67);
    }

    public function test_quiz_public_sanitizes_answers_and_resolves_opaque_matching_ids(): void
    {
        $questionId = 'question-uuid-1';
        $payload = [
            'matchingPairs' => [
                ['leftId' => 'l1', 'leftText' => 'PHP', 'rightId' => 'r1', 'rightText' => 'Laravel'],
                ['leftId' => 'l2', 'leftText' => 'JS', 'rightId' => 'r2', 'rightText' => 'React'],
            ],
        ];

        $sanitized = QuizPublic::sanitizePayload($questionId, $payload);
        $this->assertCount(2, $sanitized['matchingPairs']);

        $opaqueAnswers = [
            $questionId => [
                'matchingAnswers' => [
                    [
                        'leftId' => QuizPublic::opaqueId($questionId, 'l', 'l1'),
                        'rightId' => QuizPublic::opaqueId($questionId, 'r', 'r1'),
                    ],
                    [
                        'leftId' => QuizPublic::opaqueId($questionId, 'l', 'l2'),
                        'rightId' => QuizPublic::opaqueId($questionId, 'r', 'r2'),
                    ],
                ],
            ],
        ];

        $questions = [['id' => $questionId, 'type' => 'MATCHING', 'points' => 10, 'payload' => $payload]];
        $resolved = QuizPublic::resolveMatchingAnswers($questions, $opaqueAnswers);
        $eval = QuizEngine::evaluate($questions, $resolved);
        $this->assertSame(100, $eval['percentage']);

        // Guessing raw IDs directly must be rejected by resolveMatchingAnswers
        $rawGuess = [
            $questionId => [
                'matchingAnswers' => [
                    ['leftId' => 'l1', 'rightId' => 'r1'],
                    ['leftId' => 'l2', 'rightId' => 'r2'],
                ],
            ],
        ];
        $resolvedGuess = QuizPublic::resolveMatchingAnswers($questions, $rawGuess);
        $this->assertSame(QuizPublic::INVALID_ID, $resolvedGuess[$questionId]['matchingAnswers'][0]['leftId']);
        $this->assertSame(0, QuizEngine::evaluate($questions, $resolvedGuess)['percentage']);
    }
}
