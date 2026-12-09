<?php

declare(strict_types=1);

namespace App\View;

/**
 * Global variables
 * --------------------------------------------------------------
 * @var $app       AppContext      Application context.
 * @var $vm        object          The view model object.
 * @var $uri       SystemUri       System Uri information.
 * @var $chronos   ChronosService  The chronos datetime service.
 * @var $nav       Navigator       Navigator object to build route.
 * @var $asset     AssetService    The Asset manage service.
 * @var $lang      LangService     The language translation service.
 */

use Unicorn\Html\State\StateButton;
use Unicorn\Html\State\StateOption;
use Unicorn\Workflow\AbstractWorkflow;
use Unicorn\Workflow\Transition;
use Unicorn\Workflow\WorkflowController;
use Windwalker\Core\Application\AppContext;
use Windwalker\Core\Asset\AssetService;
use Windwalker\Core\DateTime\ChronosService;
use Windwalker\Core\Language\LangService;
use Windwalker\Core\Router\Navigator;
use Windwalker\Core\Router\SystemUri;

/**
 * @var  StateButton         $state
 * @var  string              $value
 * @var  StateButton|array   $stateButton
 * @var  AbstractWorkflow    $workflow
 * @var  AbstractWorkflow[]  $workflows
 * @var  WorkflowController  $workflowCtrl
 * @var  Transition          $transition
 * @var  \Closure            $prepareWorkflow
 * @var  ?StateOption        $currentState
 * @var  \Closure            $resolveConfirm
 */

?>

@if ($readonly)
    <?php
    $data = $prepareWorkflow($workflow);
extract($data, EXTR_OVERWRITE);
?>
    @php($attributes = $attributes->class("d-inline-block $textColor text-nowrap"))
    <div {!! $attributes !!}>
        <i class="{{ $currentState?->getIcon() ?? 'fa fa-question-circle' }} fa-fw"></i>
        @if (!$noTitle)
            <span class="me-auto ms-1">{{ $currentState?->getTitle() ?? 'Unknown State' }}</span>
        @endif
    </div>
@else
    <?php
    $bs6ButtonColor = (string) $buttonColor;
if (preg_match('/^btn-outline-(\w+)$/', $bs6ButtonColor, $bm)) {
    $bs6ButtonColor = "btn-outline theme-{$bm[1]}";
} elseif (preg_match('/^btn-(\w+)$/', $bs6ButtonColor, $bm)) {
    $bs6ButtonColor = "btn-solid theme-{$bm[1]}";
}
?>
    @php($attributes = $attributes->class('c-state-dropdown d-inline-block'))
    <div {!! $attributes !!}>
        <button
            class="btn {{ $bs6ButtonColor }} btn-{{ $size }} d-flex align-items-center {{ $textColor }} c-state-dropdown__toggle w-100 {{ $noTitle ? 'has-tooltip' : '' }}"
            type="button"
            id="{{ $buttonId }}"
            data-bs-toggle="menu"
            aria-expanded="false"
            style="{{ $buttonStyle ?? '' }}"
            title="{{ $currentState?->getTitle() }}"
            @attr('disabled', $disabled)
        >
            @if ($batch)
                {!! $slot ?? '' !!}
            @else
                @if (isset($slot))
                    {!! $slot !!}
                @else
                    @if ($currentState?->getIcon())
                        <i class="{{ $currentState?->getIcon() ?? 'fa fa-question-circle' }} fa-fw"></i>
                    @endif
                    @if (!$noTitle)
                        <span class="me-auto ms-1">{{ $currentState?->getTitle() ?? 'Unknown State' }}</span>
                    @endif
                @endif
            @endif
        </button>
        <div class="menu" aria-labelledby="{{ $buttonId }}">
            @if (isset($menuStart))
                {!! $menuStart(currentState: $currentState) !!}
            @endif
            @php($k = 1)
            @foreach ($workflows as $name => $workflow)
                <?php
        $data = $prepareWorkflow($workflow);

extract($data);
?>

                @if (!is_numeric($name))
                    <h6 class="menu-header">{{ $name }}</h6>
                @endif

                @if ($useStates)
                    @foreach ($stateButton?->getStates() as $state)
                        @php($confirmPrefix = $resolveConfirm($state, (string) $state->getValue()))
                            <a class="menu-item" href="javascript://"
                                @if ($onclick)
                                    onclick="{{ $onclick($state, $workflowCtrl) }}"
                                @elseif ($batch)
                                    @click="{{ $confirmPrefix }}$store.{{ $store }}.form.patch(null, { batch: { '{{ $workflowCtrl->getField() }}': '{{ $state->getValue() }}' } })"
                                @else
                                    @click="{{ $confirmPrefix }}$store.{{ $store }}.updateItem('{{ $id }}', null, { batch: { '{{ $workflowCtrl->getField() }}': '{{ $state->getValue() }}' } })"
                                @endif
                            >
                                @if ($state->getIcon())
                                    <i class="{{ $state->getIcon() }} fa-fw text-{{ $state->getColor() }} fg-{{ $state->getColor() }}"></i>
                                @endif
                                {{ $state->getTitle() ?? $state->getValue() }}
                            </a>
                    @endforeach
                @else
                    @foreach ($transitions as $transition)
                        @php($confirmPrefix = $resolveConfirm($transition, $transition->getName()))
                            <a class="menu-item" href="javascript://"
                                @if ($onclick)
                                    onclick="{{ $onclick($transition, $workflowCtrl) }}"
                                @elseif ($batch)
                                    @click="{{ $confirmPrefix }}$store.{{ $store }}.batch('{{ $transition->getName() }}', null, { batch: { '{{ $workflowCtrl->getField() }}': '{{ $transition->getTo() }}' } })"
                                @else
                                    @click="{{ $confirmPrefix }}$store.{{ $store }}.updateItem('{{ $id }}', null, { batch: { '{{ $workflowCtrl->getField() }}': '{{ $transition->getTo() }}' } })"
                                @endif
                            >
                                @if ($transition->getIcon())
                                    <i class="fa-fw {{ $transition->getIcon() }}"></i>
                                @endif
                                {{ $transition->getTitle() ?: $transition->getName() }}
                            </a>
                    @endforeach
                @endif

                @if ($k !== count($workflows))
                    <hr class="menu-divider">
                @endif
                @php($k++)
            @endforeach

            @if (isset($menuEnd))
                {!! $menuEnd(currentState: $currentState) !!}
            @endif
        </div>
    </div>
@endif
