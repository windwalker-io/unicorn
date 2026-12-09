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

use Windwalker\Core\Application\AppContext;
use Windwalker\Core\Asset\AssetService;
use Windwalker\Core\DateTime\ChronosService;
use Windwalker\Core\Language\LangService;
use Windwalker\Core\Router\Navigator;
use Windwalker\Core\Router\SystemUri;

/**
 * @var  \Windwalker\Form\Form  $form
 * @var  string                 $namespace
 * @var  string                 $size
 * @var  string                 $update
 * @var  string                 $copy
 */

$namespace ??= 'batch';
$id ??= 'batch-modal';
$size ??= 'lg';
$update ??= true;
$copy ??= true;
$updateButtonText ??= $lang('unicorn.core.update');
$copyButtonText ??= $lang('unicorn.core.duplicate');
?>

<dialog class="dialog {{ $size ? 'dialog-' . $size : '' }} c-batch-modal"
    id="{{ $id }}"
    aria-labelledby="{{ $id }}-label"
    x-title="batch-modal"
    x-data="{ grid: $store.{{ $store ?? 'grid' }} }"
>
    <div class="dialog-header">
        <h4 class="dialog-title" id="{{ $id }}-label">
            @lang('unicorn.batch.modal.title')
        </h4>
        <button type="button" class="btn-close" onclick="this.closest('dialog').close()" aria-label="Close">
        </button>
    </div>
    <div class="dialog-body c-batch-modal__body">
        <p class="c-batch-modal__desc">
            @lang('unicorn.batch.modal.desc')
        </p>
        <div class="c-batch-modal__form">
            @foreach ($form->getFields(null, $namespace) as $field)
                <x-field :field="$field" class="mb-3"></x-field>
            @endforeach
        </div>
    </div>
    <div class="dialog-footer d-flex justify-content-between">
        <div>
            <button type="button" class="btn btn-outline theme-secondary" onclick="this.closest('dialog').close()">
                <span class="fa fa-times"></span>
                @lang('unicorn.core.close')
            </button>
        </div>
        <div>
            @if ($update)
                <button type="button" class="btn btn-solid theme-primary ms-2"
                    @click="grid.form.patch()"
                    style="width: 150px"
                >
                    <i class="fa fa-square-pen"></i>
                    {{ $updateButtonText }}
                </button>
            @endif
            @if ($copy)
                <button type="button" class="btn btn-outline theme-primary ms-2"
                    @click="grid.form.post()"
                    style="width: 150px"
                >
                    <i class="fa fa-clone"></i>
                    {{ $copyButtonText }}
                </button>
            @endif
        </div>
    </div>
</dialog>
