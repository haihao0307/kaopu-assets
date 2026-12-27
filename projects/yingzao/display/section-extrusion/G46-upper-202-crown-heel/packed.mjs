import {upper202SharedBatches} from '../G40-upper-202-shared-boundaries/mother.mjs';
import {radialStock} from '../G41-upper-202-radial-shoulders/mother.mjs';
import {lipStock} from '../G42-upper-202-slot-lips/mother.mjs';
import {rimStock} from '../G43-upper-202-rim/mother.mjs';
import {fineReturnStock} from '../G44-upper-202-fine-returns/mother.mjs';
import {transitionStock} from '../G45-upper-202-boundary-transitions/mother.mjs';
import {heelStock} from './mother.mjs';

export function upper202PackedHeelBatches(prior=null){
  return upper202SharedBatches(prior,[
    ['../G41-upper-202-radial-shoulders/RADIAL_SUPPORT.json','radial-shoulder',radialStock],
    ['../G42-upper-202-slot-lips/LIP_SUPPORT.json','slot-lip',lipStock],
    ['../G43-upper-202-rim/RIM_SUPPORT.json','rim',rimStock],
    ['../G44-upper-202-fine-returns/FINE_RETURN_SUPPORT.json','fine-return',fineReturnStock],
    ['../G45-upper-202-boundary-transitions/TRANSITION_SUPPORT.json','transition',transitionStock],
    ['../G46-upper-202-crown-heel/HEEL_SUPPORT.json','heel',heelStock],
  ]);
}




