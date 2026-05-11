<?php

namespace App\Services;

class PasswordGeneratorService
{
    private const UPPERCASE = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
    private const LOWERCASE = 'abcdefghijklmnopqrstuvwxyz';
    private const NUMBERS = '0123456789';
    private const SYMBOLS = '!@#$%^&*()_+-=[]{}|;:,.<>?';
    private const AMBIGUOUS = 'Il1O0oB8';

    /**
     * Generate a cryptographically secure password.
     */
    public function generate(array $options = []): array
    {
        $opts = array_merge([
            'length' => 16,
            'uppercase' => true,
            'lowercase' => true,
            'numbers' => true,
            'symbols' => true,
            'exclude_ambiguous' => false,
            'pronounceable' => false,
        ], $options);

        if ($opts['pronounceable']) {
            $password = $this->generatePronounceable($opts['length']);
        } else {
            $password = $this->generateRandom($opts);
        }

        return [
            'password' => $password,
            'strength' => $this->calculateStrength($password),
            'entropy' => $this->calculateEntropy($password, $opts),
        ];
    }

    private function generateRandom(array $opts): string
    {
        $charset = '';
        $guaranteed = [];

        if ($opts['uppercase']) {
            $chars = self::UPPERCASE;
            if ($opts['exclude_ambiguous']) {
                $chars = $this->removeAmbiguous($chars);
            }
            $charset .= $chars;
            $guaranteed[] = $this->secureRandomChar($chars);
        }

        if ($opts['lowercase']) {
            $chars = self::LOWERCASE;
            if ($opts['exclude_ambiguous']) {
                $chars = $this->removeAmbiguous($chars);
            }
            $charset .= $chars;
            $guaranteed[] = $this->secureRandomChar($chars);
        }

        if ($opts['numbers']) {
            $chars = self::NUMBERS;
            if ($opts['exclude_ambiguous']) {
                $chars = $this->removeAmbiguous($chars);
            }
            $charset .= $chars;
            $guaranteed[] = $this->secureRandomChar($chars);
        }

        if ($opts['symbols']) {
            $chars = self::SYMBOLS;
            $charset .= $chars;
            $guaranteed[] = $this->secureRandomChar($chars);
        }

        if (empty($charset)) {
            $charset = self::LOWERCASE;
        }

        $length = max($opts['length'], count($guaranteed));
        $password = $guaranteed;

        while (count($password) < $length) {
            $password[] = $this->secureRandomChar($charset);
        }

        // Securely shuffle using Fisher-Yates
        $n = count($password);
        for ($i = $n - 1; $i > 0; $i--) {
            $j = random_int(0, $i);
            [$password[$i], $password[$j]] = [$password[$j], $password[$i]];
        }

        return implode('', $password);
    }

    private function generatePronounceable(int $length): string
    {
        $vowels = ['a', 'e', 'i', 'o', 'u'];
        $consonants = ['b', 'c', 'd', 'f', 'g', 'h', 'j', 'k', 'l', 'm', 'n', 'p', 'r', 's', 't', 'v', 'w', 'x', 'y', 'z'];

        $password = '';
        $useVowel = (bool) random_int(0, 1);

        for ($i = 0; $i < $length; $i++) {
            if ($useVowel) {
                $password .= $vowels[random_int(0, count($vowels) - 1)];
            } else {
                $password .= $consonants[random_int(0, count($consonants) - 1)];
            }
            $useVowel = !$useVowel;

            // Occasionally add a number
            if ($i > 0 && $i % 4 === 0 && random_int(0, 1)) {
                $password .= random_int(0, 9);
            }
        }

        return substr($password, 0, $length);
    }

    private function secureRandomChar(string $charset): string
    {
        return $charset[random_int(0, strlen($charset) - 1)];
    }

    private function removeAmbiguous(string $chars): string
    {
        return str_replace(str_split(self::AMBIGUOUS), '', $chars);
    }

    public function calculateStrength(string $password): int
    {
        $score = 0;
        $length = strlen($password);

        // Length scoring
        if ($length >= 8) $score += 10;
        if ($length >= 12) $score += 15;
        if ($length >= 16) $score += 15;
        if ($length >= 20) $score += 10;

        // Character variety
        if (preg_match('/[a-z]/', $password)) $score += 10;
        if (preg_match('/[A-Z]/', $password)) $score += 10;
        if (preg_match('/[0-9]/', $password)) $score += 10;
        if (preg_match('/[^a-zA-Z0-9]/', $password)) $score += 15;

        // Pattern penalties
        if (preg_match('/(.)\1{2,}/', $password)) $score -= 10; // repeated chars
        if (preg_match('/012|123|234|345|456|567|678|789|890/', $password)) $score -= 5; // sequential
        if (preg_match('/abc|bcd|cde|def|efg|fgh|ghi|hij|ijk|jkl|klm|lmn|mno/i', $password)) $score -= 5;

        // Bonus for mix of all types
        if (preg_match('/[a-z]/', $password) &&
            preg_match('/[A-Z]/', $password) &&
            preg_match('/[0-9]/', $password) &&
            preg_match('/[^a-zA-Z0-9]/', $password)) {
            $score += 10;
        }

        return min(100, max(0, $score));
    }

    public function calculateEntropy(string $password, array $opts = []): float
    {
        $charsetSize = 0;
        if (preg_match('/[a-z]/', $password)) $charsetSize += 26;
        if (preg_match('/[A-Z]/', $password)) $charsetSize += 26;
        if (preg_match('/[0-9]/', $password)) $charsetSize += 10;
        if (preg_match('/[^a-zA-Z0-9]/', $password)) $charsetSize += strlen(self::SYMBOLS);

        if ($charsetSize === 0) return 0;

        return round(strlen($password) * log($charsetSize, 2), 2);
    }
}
