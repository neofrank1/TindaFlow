<?php

namespace App\Http\Requests\Settings;

use App\Concerns\ProfileValidationRules;
use App\Models\User;
use App\Support\PhMobile;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class ProfileUpdateRequest extends FormRequest
{
    use ProfileValidationRules;

    protected function prepareForValidation(): void
    {
        if ($this->has('mobile')) {
            $this->merge(['mobile' => PhMobile::normalize($this->input('mobile'))]);
        }
    }

    /**
     * Get the validation rules that apply to the request.
     *
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        return [
            ...$this->profileRules($this->user()->id),
            'mobile' => [
                'sometimes',
                'nullable',
                'string',
                'regex:/^\+639\d{9}$/',
                Rule::unique(User::class, 'mobile')->ignore($this->user()->id),
            ],
            'store_name' => ['sometimes', 'required', 'string', 'max:255'],
        ];
    }
}
