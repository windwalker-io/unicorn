<?php

declare(strict_types=1);

namespace Unicorn\Form;

use Windwalker\Core\Form\FormRenderer;
use Windwalker\DOM\HTMLElement;
use Windwalker\Form\Contract\InputOptionsInterface;
use Windwalker\Form\Field\AbstractField;
use Windwalker\Form\Field\CheckboxesField;
use Windwalker\Form\Field\RadioField;
use Windwalker\Form\Field\SpacerField;
use Windwalker\Form\Field\TextField;

/**
 * The BootstrapFormRenderer class.
 */
class Bootstrap6FormRenderer extends FormRenderer
{
    public static function handleFieldConfiguration(AbstractField $field): void
    {
        if ($field instanceof SpacerField) {
            $field->wrapperAttr('data-novalidate', true);
            $field->attr('data-novalidate', true);
        }

        if ($field instanceof InputOptionsInterface) {
            if ($field instanceof RadioField) {
                $field->addClass('c-radio-field');
                $field->addWrapperClass('c-radio-field-wrapper');
            } elseif ($field instanceof CheckboxesField) {
                $field->addClass('c-checkboxes-field');
                $field->addWrapperClass('c-checkboxes-field-wrapper');
            }

            $field->setOptionWrapperHandler(
                function (HTMLElement $wrapper) {
                    $wrapper->addClass('form-field');
                    $wrapper->setAttribute('data-input-option', true);
                }
            );
            $field->setOptionHandler(
                function (HTMLElement $input) {
                    $input->addClass($input->getAttribute('type') === 'radio' ? 'radio' : 'check');
                }
            );
            $field->set('validate', ['inputOptions' => true]);
        }
    }

    public static function handleInputClasses(AbstractField $field, HTMLElement $inputElement): void
    {
        $inputElement->addClass(
            match (true) {
                $inputElement->getAttribute('type') === 'checkbox' => 'check',
                $field instanceof InputOptionsInterface => '',
                strtolower($inputElement->getName()) === 'select' && !$field->hasAttribute('multiple')
                    => 'form-control',
                $field instanceof TextField => 'form-control',
                default => ''
            }
        );
    }
}
